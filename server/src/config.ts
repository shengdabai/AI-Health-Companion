export type DeployMode = 'local' | 'production';

export type ServerConfig = {
  enabled: boolean;
  deployMode: DeployMode;
  host: '127.0.0.1' | '::1' | '0.0.0.0';
  port: number;
  allowedHosts: ReadonlySet<string>;
  allowedOrigins: ReadonlySet<string>;
  maxBodyBytes: number;
  maxConcurrent: number;
  requestsPerMinute: number;
  providerTimeoutMs: number;
  anthropicKey?: string;
  anthropicModel?: string;
  moderationEndpoint?: string;
  moderationApiKey?: string;
  moderationTimeoutMs: number;
};

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const HOST_HEADER_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*|\[::1\])(?::\d{1,5})?$/i;

const integer = (
  value: string | undefined,
  fallback: number,
  min: number,
  max: number,
  name: string,
) => {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${name} is invalid`);
  }
  return parsed;
};

const optional = (value: string | undefined, max: number, name: string) => {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > max || /[\x00-\x1f\x7f]/.test(trimmed)) {
    throw new Error(`${name} is invalid`);
  }
  return trimmed;
};

const validateLocalOrigin = (raw: string): string => {
  if (raw.includes('*')) {
    throw new Error('AI_ALLOWED_ORIGINS must not contain wildcards');
  }
  const url = new URL(raw);
  if (
    url.protocol !== 'http:' ||
    !LOOPBACK_HOSTS.has(url.hostname) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error('AI_ALLOWED_ORIGINS must contain exact loopback HTTP origins in local mode');
  }
  return url.origin;
};

const validateProductionOrigin = (raw: string): string => {
  if (raw.includes('*')) {
    throw new Error('AI_ALLOWED_ORIGINS must not contain wildcards');
  }
  const url = new URL(raw);
  if (
    url.protocol !== 'https:' ||
    !url.hostname ||
    url.hostname.includes('*') ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error('AI_ALLOWED_ORIGINS must contain exact HTTPS origins in production mode');
  }
  return url.origin;
};

const validateHostEntry = (raw: string): string => {
  if (!raw || raw.includes('*') || !HOST_HEADER_RE.test(raw)) {
    throw new Error('AI_ALLOWED_HOSTS contains an invalid host entry');
  }
  return raw.toLowerCase();
};

const validateModerationEndpoint = (raw: string | undefined, deployMode: DeployMode): string | undefined => {
  const trimmed = optional(raw, 512, 'AI_MODERATION_ENDPOINT');
  if (!trimmed) return undefined;
  if (trimmed.includes('*')) {
    throw new Error('AI_MODERATION_ENDPOINT is invalid');
  }
  const url = new URL(trimmed);
  if (url.username || url.password || url.hash) {
    throw new Error('AI_MODERATION_ENDPOINT is invalid');
  }
  if (url.protocol === 'https:') {
    return url.toString();
  }
  if (deployMode === 'local' && url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname)) {
    return url.toString();
  }
  throw new Error('AI_MODERATION_ENDPOINT must use HTTPS (or loopback HTTP in local mode)');
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const rawMode = env.AI_DEPLOY_MODE?.trim() || 'local';
  if (rawMode !== 'local' && rawMode !== 'production') {
    throw new Error('AI_DEPLOY_MODE must be "local" or "production"');
  }
  const deployMode: DeployMode = rawMode;

  const hostValue = env.AI_HOST?.trim() || '127.0.0.1';
  if (deployMode === 'local') {
    if (hostValue !== '127.0.0.1' && hostValue !== '::1') {
      throw new Error('AI_HOST must be a loopback address in local mode');
    }
  } else if (hostValue !== '127.0.0.1' && hostValue !== '::1' && hostValue !== '0.0.0.0') {
    throw new Error('AI_HOST must be 127.0.0.1, ::1, or 0.0.0.0 in production mode');
  }

  const port = integer(env.AI_PORT, 8787, 1024, 65535, 'AI_PORT');

  const defaultLocalOrigins =
    'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174';
  const rawOrigins = deployMode === 'production'
    ? env.AI_ALLOWED_ORIGINS || ''
    : env.AI_ALLOWED_ORIGINS || defaultLocalOrigins;
  const originValues = rawOrigins.split(',').map(value => value.trim()).filter(Boolean);
  if (originValues.length === 0 || originValues.length > 32) {
    throw new Error('AI_ALLOWED_ORIGINS is invalid');
  }

  const allowedOrigins = new Set(
    originValues.map(deployMode === 'production' ? validateProductionOrigin : validateLocalOrigin),
  );

  const allowedHosts = new Set<string>([`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`]);
  if (deployMode === 'production') {
    const rawHosts = env.AI_ALLOWED_HOSTS?.split(',').map(v => v.trim()).filter(Boolean) ?? [];
    if (rawHosts.length > 32) {
      throw new Error('AI_ALLOWED_HOSTS is invalid');
    }
    for (const hostEntry of rawHosts) {
      allowedHosts.add(validateHostEntry(hostEntry));
    }
    for (const origin of allowedOrigins) {
      allowedHosts.add(new URL(origin).host.toLowerCase());
    }
  }

  return {
    enabled: env.AI_SERVICE_ENABLED === 'true',
    deployMode,
    host: hostValue,
    port,
    allowedHosts,
    allowedOrigins,
    maxBodyBytes: integer(env.AI_MAX_BODY_BYTES, 32_768, 1024, 65_536, 'AI_MAX_BODY_BYTES'),
    maxConcurrent: integer(env.AI_MAX_CONCURRENT, 4, 1, 16, 'AI_MAX_CONCURRENT'),
    requestsPerMinute: integer(env.AI_REQUESTS_PER_MINUTE, 20, 1, 120, 'AI_REQUESTS_PER_MINUTE'),
    providerTimeoutMs: integer(env.AI_PROVIDER_TIMEOUT_MS, 25_000, 1000, 120_000, 'AI_PROVIDER_TIMEOUT_MS'),
    anthropicKey: optional(env.ANTHROPIC_API_KEY, 512, 'ANTHROPIC_API_KEY'),
    anthropicModel: optional(env.ANTHROPIC_MODEL, 200, 'ANTHROPIC_MODEL'),
    moderationEndpoint: validateModerationEndpoint(env.AI_MODERATION_ENDPOINT, deployMode),
    moderationApiKey: optional(env.AI_MODERATION_API_KEY, 512, 'AI_MODERATION_API_KEY'),
    moderationTimeoutMs: integer(env.AI_MODERATION_TIMEOUT_MS, 5_000, 500, 30_000, 'AI_MODERATION_TIMEOUT_MS'),
  };
}

export function providerReady(config: ServerConfig, provider: 'anthropic'): boolean {
  if (!config.enabled) return false;
  return provider === 'anthropic' && Boolean(config.anthropicKey && config.anthropicModel);
}
