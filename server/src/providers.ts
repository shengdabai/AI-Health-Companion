import Anthropic from '@anthropic-ai/sdk';
import type { ModelTask } from './contracts.js';
import type { ServerConfig } from './config.js';

export interface ProviderAdapter {
  invoke(task: ModelTask, config: ServerConfig, signal: AbortSignal): Promise<unknown>;
}

export const OFFICIAL_ENDPOINTS = {
  anthropic: 'https://api.anthropic.com',
} as const;

export const anthropicClientOptions = (apiKey: string) => ({
  apiKey,
  authToken: null,
  baseURL: OFFICIAL_ENDPOINTS.anthropic,
});

export const anthropicSystem = (task: ModelTask) =>
  `${task.system}\nReturn JSON that exactly matches this server-owned JSON Schema:\n${JSON.stringify(task.schema)}`;

/**
 * Safely parses JSON from model text, including responses wrapped in Markdown code fences
 * (e.g. ```json ... ``` or ``` ... ```).
 */
export function parseModelJson(value: string | undefined): unknown {
  if (!value || !value.trim()) {
    throw new Error('empty provider response');
  }

  const trimmed = value.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Fallback 1: extract fenced Markdown JSON block
    const fenceMatch = /```(?:json)?\s*\r?\n?([\s\S]*?)\r?\n?```/i.exec(trimmed);
    if (fenceMatch?.[1]) {
      return JSON.parse(fenceMatch[1].trim());
    }

    // Fallback 2: extract outermost JSON object if surrounded by brief prose
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }

    throw new Error('invalid JSON provider response');
  }
}

export class OfficialProviderAdapter implements ProviderAdapter {
  async invoke(task: ModelTask, config: ServerConfig, signal: AbortSignal): Promise<unknown> {
    const client = new Anthropic(anthropicClientOptions(config.anthropicKey!));
    const response = await client.messages.create(
      {
        model: config.anthropicModel!,
        max_tokens: 2048,
        system: anthropicSystem(task),
        messages: [{ role: 'user', content: task.prompt }],
      },
      { signal, timeout: config.providerTimeoutMs, maxRetries: 0 },
    );
    const text = response.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('\n');
    return parseModelJson(text);
  }
}
