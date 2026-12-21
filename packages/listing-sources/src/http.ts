import { ListingSourceError, type ListingSourceId, type ListingSourceLogEvent } from "./types.js";

export interface HttpClientOptions {
  baseUrl: string;
  source: ListingSourceId;
  /** Minimum delay between outbound requests to this source (rate limiting). */
  rateLimitMs?: number;
  /** In-memory response cache TTL; 0 disables caching. */
  cacheTtlMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  onLog?: (event: ListingSourceLogEvent) => void;
}

type QueryValue = string | number | boolean | undefined | null;

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Small HTTP client used by all listing adapters. It centralises the Phase 2
 * cross-cutting concerns: per-source rate limiting, response caching, retries
 * with exponential backoff for transient failures, and structured error logs.
 */
export class SourceHttpClient {
  readonly source: ListingSourceId;
  readonly baseUrl: string;
  private readonly rateLimitMs: number;
  private readonly cacheTtlMs: number;
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private readonly onLog: (event: ListingSourceLogEvent) => void;
  private nextRequestAt = 0;
  private readonly cache = new Map<string, { expiresAt: number; value: unknown }>();

  constructor(options: HttpClientOptions) {
    this.source = options.source;
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.rateLimitMs = options.rateLimitMs ?? 150;
    this.cacheTtlMs = options.cacheTtlMs ?? 15_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.retryBaseDelayMs = options.retryBaseDelayMs ?? 250;
    this.timeoutMs = options.timeoutMs ?? 8_000;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.sleep = options.sleep ?? defaultSleep;
    this.now = options.now ?? (() => Date.now());
    this.onLog =
      options.onLog ??
      ((event) => {
        const line = `[listing-sources:${event.source}] ${event.message}`;
        if (event.level === "error") console.error(line, event.meta ?? "");
        else if (event.level === "warn") console.warn(line, event.meta ?? "");
      });
  }

  buildUrl(path: string, params: Record<string, QueryValue> = {}): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
    return url.toString();
  }

  async getJson<T>(path: string, params: Record<string, QueryValue> = {}): Promise<T> {
    const url = this.buildUrl(path, params);
    const now = this.now();
    if (this.cacheTtlMs > 0) {
      const cached = this.cache.get(url);
      if (cached && cached.expiresAt > now) {
        return structuredClone(cached.value) as T;
      }
      if (cached) this.cache.delete(url);
    }

    let lastError: ListingSourceError | null = null;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      await this.throttle();
      let response: Response;
      try {
        response = await this.fetchImpl(url, {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        lastError = new ListingSourceError({
          source: this.source,
          code: "network_error",
          message: `Could not reach ${this.source} at ${url}: ${message}`,
          retryable: true,
          cause: error,
        });
        if (attempt < this.maxRetries) {
          this.log("warn", `Request failed (${message}); retrying`, { url, attempt: attempt + 1 });
          await this.sleep(this.retryBaseDelayMs * 2 ** attempt);
          continue;
        }
        throw lastError;
      }

      if (response.ok) {
        let payload: unknown;
        try {
          payload = await response.json();
        } catch (error) {
          throw new ListingSourceError({
            source: this.source,
            code: "invalid_response",
            message: `${this.source} returned a non-JSON response for ${url}`,
            cause: error,
          });
        }
        if (this.cacheTtlMs > 0) {
          this.cache.set(url, { expiresAt: this.now() + this.cacheTtlMs, value: payload });
        }
        return payload as T;
      }

      if (response.status === 404) {
        throw new ListingSourceError({
          source: this.source,
          code: "not_found",
          message: `${this.source} returned 404 for ${url}`,
          status: 404,
        });
      }

      const retryable = response.status === 429 || response.status >= 500;
      lastError = new ListingSourceError({
        source: this.source,
        code: response.status === 429 ? "rate_limited" : "http_error",
        message: `${this.source} responded with HTTP ${response.status} for ${url}`,
        retryable,
        status: response.status,
      });
      if (retryable && attempt < this.maxRetries) {
        this.log("warn", `HTTP ${response.status}; retrying`, { url, attempt: attempt + 1 });
        await this.sleep(this.retryBaseDelayMs * 2 ** attempt);
        continue;
      }
      throw lastError;
    }

    throw (
      lastError ??
      new ListingSourceError({
        source: this.source,
        code: "network_error",
        message: `Request to ${this.source} failed`,
        retryable: true,
      })
    );
  }

  private log(level: ListingSourceLogEvent["level"], message: string, meta?: Record<string, unknown>): void {
    this.onLog({ source: this.source, level, message, meta });
  }

  private async throttle(): Promise<void> {
    if (this.rateLimitMs <= 0) return;
    const waitMs = this.nextRequestAt - this.now();
    if (waitMs > 0) await this.sleep(waitMs);
    this.nextRequestAt = this.now() + this.rateLimitMs;
  }
}
