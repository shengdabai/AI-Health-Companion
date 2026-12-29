import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { ContractError, isHttpOperation, OPERATIONS } from './contracts.js';
import { providerReady, type ServerConfig } from './config.js';
import {
  checkLocalModeration,
  checkUpstreamModeration,
  detectCrisisTriage,
  inspectPayloadPolicy,
  moderateContent,
  type UpstreamModerationFn,
} from './moderation.js';
import type { ProviderAdapter } from './providers.js';

const RESPONSE_LIMIT_BYTES = 64_000;

type ErrorCode =
  | 'BAD_REQUEST'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'PAYLOAD_TOO_LARGE'
  | 'PAYLOAD_DEPTH_EXCEEDED'
  | 'MODERATION_BLOCKED'
  | 'MODERATION_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'BUSY'
  | 'SERVICE_UNAVAILABLE'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_FAILED'
  | 'INVALID_PROVIDER_RESPONSE';

const failure = (code: ErrorCode, message: string, retryable: boolean) => ({
  ok: false as const,
  error: { code, message, retryable },
});

class Semaphore {
  private active = 0;
  constructor(private readonly max: number) {}
  tryAcquire(): (() => void) | undefined {
    if (this.active >= this.max) return undefined;
    this.active++;
    let released = false;
    return () => {
      if (!released) {
        released = true;
        this.active--;
      }
    };
  }
}

class MinuteBudget {
  private readonly entries = new Map<string, { start: number; count: number }>();
  constructor(private readonly limit: number) {}
  take(key: string, now = Date.now()): boolean {
    const current = this.entries.get(key);
    if (!current || now - current.start >= 60_000) {
      this.entries.set(key, { start: now, count: 1 });
      return true;
    }
    if (current.count >= this.limit) return false;
    current.count++;
    return true;
  }
}

const remoteKey = (request: IncomingMessage) => request.socket.remoteAddress || 'loopback';

const originFor = (request: IncomingMessage, config: ServerConfig): string | undefined => {
  const host = request.headers.host?.toLowerCase();
  if (!host || !config.allowedHosts.has(host)) return undefined;
  const origin = request.headers.origin;
  if (origin !== undefined && !config.allowedOrigins.has(origin)) return undefined;
  return origin;
};

const setCors = (response: ServerResponse, origin?: string) => {
  if (!origin) return;
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Vary', 'Origin');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Access-Control-Max-Age', '600');
};

const sendJson = (response: ServerResponse, status: number, value: unknown, origin?: string) => {
  if (response.destroyed || response.writableEnded) return;
  const body = JSON.stringify(value);
  setCors(response, origin);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(body);
};

const readJson = async (request: IncomingMessage, limit: number): Promise<unknown> => {
  if (request.headers['content-encoding']) {
    throw new ContractError('INVALID_INPUT', 'content encoding is not supported');
  }
  const declared = Number(request.headers['content-length'] || 0);
  if (Number.isFinite(declared) && declared > limit) {
    throw new ContractError('INVALID_INPUT', 'request is too large');
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const raw of request) {
    const chunk = Buffer.from(raw);
    total += chunk.length;
    if (total > limit) {
      request.resume();
      throw new ContractError('INVALID_INPUT', 'request is too large');
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ContractError('INVALID_INPUT', 'invalid JSON');
  }
};

const requestEnvelope = (raw: unknown): unknown => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ContractError('INVALID_INPUT', 'request must be an object');
  }
  const value = raw as Record<string, unknown>;
  if (
    value.version !== 1 ||
    !('input' in value) ||
    Object.keys(value).some(key => key !== 'version' && key !== 'input')
  ) {
    throw new ContractError('INVALID_INPUT', 'request contract is invalid');
  }
  return value.input;
};

const providerError = (error: unknown) =>
  error instanceof ContractError
    ? { status: 502, body: failure('INVALID_PROVIDER_RESPONSE', 'AI provider returned an invalid response.', true) }
    : { status: 502, body: failure('PROVIDER_FAILED', 'AI provider request failed.', true) };

const abortPromise = (signal: AbortSignal): Promise<never> =>
  new Promise((_, reject) => {
    if (signal.aborted) reject(signal.reason);
    else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });

const safePath = (value: string | undefined): string | undefined => {
  try {
    const parsed = new URL(value || '/', 'http://local');
    if (parsed.origin !== 'http://local') return undefined;
    return parsed.pathname;
  } catch {
    return undefined;
  }
};

export interface ServerDependencies {
  upstreamModeration?: UpstreamModerationFn;
}

export function createLocalAiServer(
  config: ServerConfig,
  providers: ProviderAdapter,
  deps: ServerDependencies = {},
): Server {
  const semaphore = new Semaphore(config.maxConcurrent);
  const bodySemaphore = new Semaphore(config.maxConcurrent * 2);
  const budget = new MinuteBudget(config.requestsPerMinute);

  const server = createServer(async (request, response) => {
    const host = request.headers.host?.toLowerCase();
    const origin = originFor(request, config);
    if (!host || !config.allowedHosts.has(host) || (request.headers.origin !== undefined && !origin)) {
      sendJson(response, 403, failure('FORBIDDEN', 'Request origin is not allowed.', false));
      return;
    }
    if (request.method === 'OPTIONS') {
      setCors(response, origin);
      response.writeHead(204, { 'Cache-Control': 'no-store' });
      response.end();
      return;
    }
    if (request.method !== 'POST') {
      sendJson(response, 405, failure('METHOD_NOT_ALLOWED', 'Only POST is supported.', false), origin);
      return;
    }

    const pathname = safePath(request.url);
    if (!pathname) {
      sendJson(response, 400, failure('BAD_REQUEST', 'Request target is invalid.', false), origin);
      return;
    }

    const match = /^\/v1\/operations\/([a-z0-9-]+)$/.exec(pathname);
    if (!match || !isHttpOperation(match[1]!)) {
      sendJson(response, 404, failure('NOT_FOUND', 'Operation not found.', false), origin);
      return;
    }

    if (!(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      sendJson(response, 415, failure('UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.', false), origin);
      return;
    }

    if (!budget.take(remoteKey(request))) {
      sendJson(response, 429, failure('RATE_LIMITED', 'Local request budget exceeded.', true), origin);
      return;
    }

    const operation = match[1]!;
    const spec = OPERATIONS[operation];
    const releaseBody = bodySemaphore.tryAcquire();
    if (!releaseBody) {
      sendJson(response, 503, failure('BUSY', 'AI service is busy.', true), origin);
      return;
    }

    let rawBody: unknown;
    try {
      rawBody = await readJson(request, config.maxBodyBytes);
    } catch (error) {
      const tooLarge = error instanceof ContractError && error.message.includes('too large');
      sendJson(
        response,
        tooLarge ? 413 : 400,
        failure(
          tooLarge ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST',
          tooLarge ? 'Request body is too large.' : 'Request body is invalid.',
          false,
        ),
        origin,
      );
      return;
    } finally {
      releaseBody();
    }

    // Fail-closed 422 on user BYOK/custom endpoint keys or excessive payload nesting depth BEFORE schema validation
    const policyCheck = inspectPayloadPolicy(rawBody);
    if (!policyCheck.ok) {
      sendJson(response, 422, failure(policyCheck.code, policyCheck.message, false), origin);
      return;
    }

    let input: Record<string, unknown>;
    try {
      input = spec.validateInput(requestEnvelope(rawBody));
    } catch {
      sendJson(response, 400, failure('BAD_REQUEST', 'Request body is invalid.', false), origin);
      return;
    }

    const questionText = String(input.question);

    // 1. Deterministic local NSFW / jailbreak moderation (never blocks crisis terms)
    const localInputVerdict = checkLocalModeration(questionText);
    if (localInputVerdict.status === 'blocked') {
      sendJson(
        response,
        422,
        failure('MODERATION_BLOCKED', 'Request was blocked by content safety policy.', false),
        origin,
      );
      return;
    }

    // 2. Deterministic medical emergency & self-harm crisis triage BEFORE upstream moderation and BEFORE any LLM call
    const crisis = detectCrisisTriage(questionText);
    if (crisis) {
      sendJson(response, 200, { ok: true as const, data: crisis.response }, origin);
      return;
    }

    // 3. Optional upstream input moderation (fail-closed 503 on error/timeout, 422 on block)
    const upstreamInputVerdict = await checkUpstreamModeration(
      questionText,
      'input',
      config,
      deps.upstreamModeration,
    );
    if (upstreamInputVerdict.status === 'blocked') {
      sendJson(
        response,
        422,
        failure('MODERATION_BLOCKED', 'Request was blocked by content safety policy.', false),
        origin,
      );
      return;
    }
    if (upstreamInputVerdict.status === 'unavailable') {
      sendJson(
        response,
        503,
        failure('MODERATION_UNAVAILABLE', 'Content safety service is temporarily unavailable.', true),
        origin,
      );
      return;
    }

    const task = spec.task(input);
    if (!providerReady(config, task.provider)) {
      sendJson(response, 503, failure('SERVICE_UNAVAILABLE', 'AI service is not configured.', true), origin);
      return;
    }

    const release = semaphore.tryAcquire();
    if (!release) {
      sendJson(response, 503, failure('BUSY', 'AI service is busy.', true), origin);
      return;
    }

    const controller = new AbortController();
    let timedOut = false;
    let actualSettled = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new DOMException('timeout', 'TimeoutError'));
    }, config.providerTimeoutMs);
    const disconnect = () => {
      if (!response.writableEnded) {
        controller.abort(new DOMException('client disconnected', 'AbortError'));
      }
    };
    response.once('close', disconnect);

    const actual = Promise.resolve()
      .then(() => providers.invoke(task, config, controller.signal))
      .then(
        value => {
          actualSettled = true;
          return value;
        },
        error => {
          actualSettled = true;
          throw error;
        },
      );

    try {
      const raw = await Promise.race([actual, abortPromise(controller.signal)]);
      const data = spec.validateOutput(raw);

      // Output moderation (hardened local + fail-closed upstream)
      const combinedOutput = [data.answer, ...data.suggestions].join('\n');
      const outputVerdict = await moderateContent(combinedOutput, 'output', config, deps.upstreamModeration);
      if (outputVerdict.status === 'blocked') {
        sendJson(
          response,
          422,
          failure('MODERATION_BLOCKED', 'Response was blocked by content safety policy.', false),
          origin,
        );
        return;
      }
      if (outputVerdict.status === 'unavailable') {
        sendJson(
          response,
          503,
          failure('MODERATION_UNAVAILABLE', 'Content safety service is temporarily unavailable.', true),
          origin,
        );
        return;
      }

      const envelope = { ok: true as const, data };
      if (Buffer.byteLength(JSON.stringify(envelope)) > RESPONSE_LIMIT_BYTES) {
        throw new ContractError('INVALID_PROVIDER_RESPONSE', 'response is too large');
      }
      sendJson(response, 200, envelope, origin);
    } catch (error) {
      if (timedOut) {
        sendJson(response, 504, failure('PROVIDER_TIMEOUT', 'AI provider timed out.', true), origin);
      } else if (!controller.signal.aborted) {
        const mapped = providerError(error);
        sendJson(response, mapped.status, mapped.body, origin);
      }
    } finally {
      clearTimeout(timer);
      response.off('close', disconnect);
      if (actualSettled) release();
      else void actual.then(release, release);
    }
  });

  // Explicitly refuse WebSocket upgrades (all Live operations removed to minimize attack surface)
  server.on('upgrade', (_request, socket) => {
    socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    socket.destroy();
  });

  server.headersTimeout = Math.min(15_000, config.providerTimeoutMs);
  server.requestTimeout = Math.min(30_000, config.providerTimeoutMs + 5_000);
  return server;
}
