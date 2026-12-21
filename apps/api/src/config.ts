import { Context, Effect, Layer } from "effect";

export interface LlmConfig {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly model: string;
}

export interface IngestionConfig {
  /** How often the scheduled incremental refresh runs; 0 disables the schedule. */
  readonly intervalMinutes: number;
  /** Run a full collection shortly after the API starts. */
  readonly refreshOnStart: boolean;
  readonly pageSize: number;
  readonly maxPages: number;
  readonly rateLimitMs: number;
  readonly cacheTtlMs: number;
}

export interface AppConfigShape {
  readonly port: number;
  readonly webOrigin: string;
  readonly sessionSecret: string;
  readonly llm: LlmConfig | null;
  readonly version: string;
  readonly listingPortalUrl: string;
  readonly videoAppUrl: string;
  readonly ingestion: IngestionConfig;
}

function numberEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function boolEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  return !["false", "0", "no", "off"].includes(raw.trim().toLowerCase());
}

export class AppConfig extends Context.Tag("@rentlens/AppConfig")<AppConfig, AppConfigShape>() {}

export const AppConfigLive = Layer.effect(
  AppConfig,
  Effect.sync(() => {
    const apiKey = (process.env.FIREWORKS_API_KEY ?? "").trim();
    const baseUrl = (process.env.FIREWORKS_BASE_URL ?? "https://api.fireworks.ai/inference/v1").replace(/\/+$/, "");
    const model = process.env.FIREWORKS_MODEL ?? "accounts/fireworks/models/deepseek-v4p1-flash";
    return {
      port: Number(process.env.API_PORT ?? 4000),
      webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
      sessionSecret: process.env.SESSION_SECRET ?? "rentlens-dev-secret",
      llm: apiKey ? { apiKey, baseUrl, model } : null,
      version: "0.2.0-phase2",
      listingPortalUrl: (process.env.LISTING_PORTAL_URL ?? "http://localhost:4100").replace(/\/+$/, ""),
      videoAppUrl: (process.env.VIDEO_APP_URL ?? "http://localhost:4200").replace(/\/+$/, ""),
      ingestion: {
        intervalMinutes: numberEnv("INGESTION_INTERVAL_MINUTES", 15),
        refreshOnStart: boolEnv("INGESTION_REFRESH_ON_START", true),
        pageSize: Math.min(50, Math.max(1, Math.round(numberEnv("INGESTION_PAGE_SIZE", 20)))),
        maxPages: Math.max(1, Math.round(numberEnv("INGESTION_MAX_PAGES", 50))),
        rateLimitMs: Math.max(0, Math.round(numberEnv("INGESTION_RATE_LIMIT_MS", 150))),
        cacheTtlMs: Math.max(0, Math.round(numberEnv("INGESTION_CACHE_TTL_MS", 15_000))),
      },
    } satisfies AppConfigShape;
  }),
);
