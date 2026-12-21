import { Agent, fetch as undiciFetch } from "undici";
import type { LlmConfig } from "../config.js";

/**
 * Some networks take >250ms to establish TLS to Fireworks' edge, which trips
 * Node's default happy-eyeballs attempt timeout. A dedicated agent with a
 * longer attempt timeout keeps the connection reliable without blocking others.
 */
const agent = new Agent({
  connect: { autoSelectFamilyAttemptTimeout: 4000, timeout: 20_000 },
  headersTimeout: 90_000,
  bodyTimeout: 90_000,
});

export class LlmRequestError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "LlmRequestError";
    this.status = status;
  }
}

export interface JsonCompletionRequest {
  readonly system: string;
  readonly user: string;
  readonly schemaName: string;
  readonly schema: Record<string, unknown>;
  readonly maxTokens?: number;
}

export interface JsonCompletionResult {
  readonly content: string;
  readonly model: string;
  readonly durationMs: number;
}

const RETRYABLE_STATUS = new Set([408, 409, 425, 429, 500, 502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractContent(payload: unknown): string {
  const choices = (payload as { choices?: Array<{ message?: { content?: unknown }; finish_reason?: string }> }).choices;
  const choice = choices?.[0];
  if (!choice) return "";
  if (choice.finish_reason === "length") {
    throw new LlmRequestError("The model ran out of output tokens before finishing its answer");
  }
  const content = choice.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) =>
        part && typeof part === "object" && "text" in part ? String((part as { text: unknown }).text) : "",
      )
      .join("");
  }
  return "";
}

export async function createJsonCompletion(
  config: LlmConfig,
  request: JsonCompletionRequest,
): Promise<JsonCompletionResult> {
  const started = Date.now();
  const body = {
    model: config.model,
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: request.user },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: request.schemaName, schema: request.schema },
    },
    temperature: 0.1,
    max_tokens: request.maxTokens ?? 6000,
  };

  let lastError: LlmRequestError | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await undiciFetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(75_000),
        dispatcher: agent,
      });
      const text = await response.text();
      if (!response.ok) {
        const message = `Fireworks request failed with status ${response.status}: ${text.slice(0, 300)}`;
        if (RETRYABLE_STATUS.has(response.status) && attempt === 0) {
          lastError = new LlmRequestError(message, response.status);
          await sleep(600);
          continue;
        }
        throw new LlmRequestError(message, response.status);
      }
      let payload: unknown;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new LlmRequestError("Fireworks returned a non-JSON response");
      }
      const content = extractContent(payload);
      if (!content.trim()) {
        throw new LlmRequestError("The model returned an empty response");
      }
      return {
        content,
        model: (payload as { model?: string }).model ?? config.model,
        durationMs: Date.now() - started,
      };
    } catch (error) {
      if (error instanceof LlmRequestError) {
        if (attempt === 0 && (error.status === undefined || RETRYABLE_STATUS.has(error.status))) {
          lastError = error;
          await sleep(600);
          continue;
        }
        throw error;
      }
      const message = error instanceof Error ? error.message : String(error);
      lastError = new LlmRequestError(`Could not reach the AI provider: ${message}`);
      if (attempt === 0) {
        await sleep(600);
        continue;
      }
    }
  }
  throw lastError ?? new LlmRequestError("The AI provider did not respond");
}
