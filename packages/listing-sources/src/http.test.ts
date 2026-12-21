import { describe, expect, it } from "vitest";
import { SourceHttpClient, type HttpClientOptions } from "./http.js";
import { ListingSourceError } from "./types.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function makeClient(
  fetchImpl: typeof fetch,
  overrides: Partial<HttpClientOptions> = {},
): { client: SourceHttpClient; sleeps: number[]; logs: { level: string; message: string }[] } {
  const sleeps: number[] = [];
  const logs: { level: string; message: string }[] = [];
  const client = new SourceHttpClient({
    baseUrl: "http://example.test/",
    source: "property_portal",
    fetchImpl,
    rateLimitMs: 0,
    cacheTtlMs: 0,
    maxRetries: 2,
    retryBaseDelayMs: 0,
    onLog: (event) => logs.push({ level: event.level, message: event.message }),
    sleep: async (ms) => {
      sleeps.push(ms);
    },
    ...overrides,
  });
  return { client, sleeps, logs };
}

describe("SourceHttpClient", () => {
  it("builds URLs and omits empty parameters", () => {
    const { client } = makeClient(async () => jsonResponse({}));
    expect(client.buildUrl("/api/listings", { page: 2, city: "Cape Town", empty: "", missing: undefined })).toBe(
      "http://example.test/api/listings?page=2&city=Cape+Town",
    );
  });

  it("retries transient failures with backoff and logs a warning", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls++;
      return calls === 1 ? jsonResponse({ error: "unavailable" }, 503) : jsonResponse({ ok: true });
    }) as typeof fetch;
    const { client, sleeps, logs } = makeClient(fetchImpl, { retryBaseDelayMs: 50 });
    await expect(client.getJson<{ ok: boolean }>("/api/listings")).resolves.toEqual({ ok: true });
    expect(calls).toBe(2);
    expect(sleeps).toEqual([50]);
    expect(logs.some((log) => log.level === "warn" && log.message.includes("HTTP 503"))).toBe(true);
  });

  it("retries network errors and then throws a retryable network_error", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls++;
      throw new Error("connection refused");
    }) as typeof fetch;
    const { client } = makeClient(fetchImpl, { maxRetries: 1 });
    const error = await client.getJson("/api/listings").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ListingSourceError);
    expect(error).toMatchObject({ source: "property_portal", code: "network_error", retryable: true });
    expect(calls).toBe(2);
  });

  it("does not retry 404 or other client errors", async () => {
    let calls = 0;
    const notFoundFetch = (async () => {
      calls++;
      return jsonResponse({ error: "not found" }, 404);
    }) as typeof fetch;
    const notFound = makeClient(notFoundFetch).client;
    await expect(notFound.getJson("/api/listings/missing")).rejects.toMatchObject({
      code: "not_found",
      retryable: false,
      status: 404,
    });
    expect(calls).toBe(1);

    const badRequestFetch = (async () => jsonResponse({ error: "bad request" }, 400)) as typeof fetch;
    await expect(makeClient(badRequestFetch).client.getJson("/api/listings")).rejects.toMatchObject({
      code: "http_error",
      retryable: false,
      status: 400,
    });
  });

  it("rejects non-JSON responses", async () => {
    const fetchImpl = (async () => new Response("<html>oops</html>", { status: 200 })) as typeof fetch;
    await expect(makeClient(fetchImpl).client.getJson("/api/listings")).rejects.toMatchObject({
      code: "invalid_response",
    });
  });

  it("caches successful responses per URL and expires them after the TTL", async () => {
    let calls = 0;
    let now = 1_000;
    const fetchImpl = (async () => {
      calls++;
      return jsonResponse({ calls });
    }) as typeof fetch;
    const { client } = makeClient(fetchImpl, { cacheTtlMs: 500, now: () => now });

    await expect(client.getJson<{ calls: number }>("/api/listings", { page: 1 })).resolves.toEqual({ calls: 1 });
    await expect(client.getJson<{ calls: number }>("/api/listings", { page: 1 })).resolves.toEqual({ calls: 1 });
    expect(calls).toBe(1);

    await client.getJson("/api/listings", { page: 2 });
    expect(calls).toBe(2);

    now += 600;
    await expect(client.getJson<{ calls: number }>("/api/listings", { page: 1 })).resolves.toEqual({ calls: 3 });
    expect(calls).toBe(3);
  });

  it("rate limits consecutive requests per client", async () => {
    let now = 1_000;
    const sleeps: number[] = [];
    const fetchImpl = (async () => jsonResponse({ ok: true })) as typeof fetch;
    const client = new SourceHttpClient({
      baseUrl: "http://example.test",
      source: "property_portal",
      fetchImpl,
      rateLimitMs: 100,
      cacheTtlMs: 0,
      now: () => now,
      sleep: async (ms) => {
        sleeps.push(ms);
        now += ms;
      },
    });
    await client.getJson("/api/listings", { page: 1 });
    await client.getJson("/api/listings", { page: 2 });
    expect(sleeps).toEqual([100]);
  });
});
