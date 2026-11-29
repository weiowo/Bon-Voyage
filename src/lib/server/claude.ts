import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';

/** Override with `AI_MODEL` to switch models without a code change. */
export const AI_MODEL = process.env.AI_MODEL ?? 'claude-sonnet-5-5';

let client: Anthropic | undefined;

export class AiError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message);
  }
}

function getClient() {
  // Require an explicit key: without one the SDK would fall back to other
  // credentials on the machine (e.g. a CLI login), billing the wrong account.
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new AiError('伺服器尚未設定 ANTHROPIC_API_KEY', 503);
  client ??= new Anthropic({ apiKey });
  return client;
}

/**
 * One structured-output call: returns the response parsed and validated against `schema`.
 * Thinking stays at its adaptive default; `effort` trades depth for latency and cost.
 */
export async function generateStructured<S extends z.ZodType>({
  system, prompt, schema, effort = 'medium', maxTokens = 16000,
}: {
  system: string;
  prompt: string;
  schema: S;
  effort?: 'low' | 'medium' | 'high';
  maxTokens?: number;
}): Promise<z.infer<S>> {
  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: AI_MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: prompt }],
      output_config: { effort, format: betaZodOutputFormat(schema) },
      // If a safety classifier declines, the API retries on Anthropic's recommended model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
  } catch (error) {
    // Keep the API's own message in the server log; the client only gets a generic one.
    if (error instanceof Anthropic.APIError) console.error('[ai] Claude API error', error.status, error.message);
    if (error instanceof Anthropic.RateLimitError) throw new AiError('AI 服務忙碌中，請稍後再試', 429);
    if (error instanceof Anthropic.AuthenticationError) throw new AiError('AI 服務的 API key 設定有誤', 500);
    if (error instanceof Anthropic.APIError) throw new AiError(`AI 服務錯誤（${error.status ?? '連線'}）`);
    throw error;
  }

  if (response.stop_reason === 'refusal') throw new AiError('AI 無法處理這個請求，換個說法試試', 422);
  if (response.stop_reason === 'max_tokens') throw new AiError('AI 回應太長被截斷了，請減少天數再試', 502);
  if (!response.parsed_output) throw new AiError('AI 回傳的格式不正確，請再試一次');
  return response.parsed_output;
}

/** Turns any thrown error into a JSON error response. */
export function aiErrorResponse(error: unknown): Response {
  if (error instanceof AiError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error('[ai] unexpected error', error);
  return Response.json({ error: 'AI 服務發生未預期的錯誤' }, { status: 500 });
}
