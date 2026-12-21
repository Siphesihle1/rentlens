import { Effect } from "effect";
import type { Db } from "@rentlens/db";
import {
  computeContentHash,
  createListingSources,
  LISTING_SOURCE_IDS,
  type ListingSource,
  type ListingSourceId,
  type ListingSourceLogEvent,
  type SourceCoverage,
} from "@rentlens/listing-sources";
import { AppConfig, type AppConfigShape } from "../config.js";
import { Database } from "../db.js";
import {
  createSyncRun,
  deactivateListingsNotSeen,
  finishSyncRun,
  getLastSuccessfulSyncRun,
  getListingHashesForSource,
  toSyncRunDto,
  upsertListing,
  type SyncRunDto,
} from "../repositories/listings.js";

export type IngestionTrigger = "manual" | "scheduled" | "startup";
export type IngestionMode = "full" | "incremental";

export interface IngestionOptions {
  sources?: string[] | null;
  mode?: IngestionMode | null;
  trigger?: IngestionTrigger;
}

export interface IngestionSummary {
  status: "success" | "partial" | "failed";
  trigger: IngestionTrigger;
  startedAt: string;
  finishedAt: string;
  runs: SyncRunDto[];
  totalNew: number;
  totalUpdated: number;
  totalUnchanged: number;
  totalRemoved: number;
}

export const SOURCE_META: Record<ListingSourceId, { displayName: string; kind: "property_portal" | "video_social" }> = {
  property_portal: { displayName: "Rental Property (mock)", kind: "property_portal" },
  video_content_app: { displayName: "RentTok (mock)", kind: "video_social" },
};

function errorMessage(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 500);
}

function logSourceEvent(event: ListingSourceLogEvent): void {
  if (event.level === "info") return;
  const line = `[ingestion:${event.source}] ${event.message}`;
  if (event.level === "error") console.error(line, event.meta ?? "");
  else console.warn(line, event.meta ?? "");
}

async function ingestSource(
  db: Db,
  source: ListingSource,
  options: { trigger: IngestionTrigger; requestedMode: IngestionMode; config: AppConfigShape },
): Promise<SyncRunDto> {
  const startedAt = new Date();
  const startedMs = Date.now();
  const runRow = await createSyncRun(db, {
    source: source.source,
    trigger: options.trigger,
    startedAt: startedAt.toISOString(),
  });

  let pagesFetched = 0;
  let listingsFetched = 0;
  let listingsNew = 0;
  let listingsUpdated = 0;
  let listingsUnchanged = 0;
  let listingsRemoved = 0;
  let coverage: SourceCoverage | null = null;

  try {
    let mode = options.requestedMode;
    let updatedSince: string | undefined;
    if (mode === "incremental") {
      const lastSuccess = await getLastSuccessfulSyncRun(db, source.source);
      if (lastSuccess?.finishedAt) {
        updatedSince = new Date(lastSuccess.finishedAt).toISOString();
      } else {
        // No previous successful run — fall back to a full collection.
        mode = "full";
      }
    }

    const existing = await getListingHashesForSource(db, source.source);
    const seen = new Set<string>();
    const { pageSize, maxPages } = options.config.ingestion;

    for (let page = 1; page <= maxPages; page++) {
      const result = await source.search({ page, pageSize, updatedSince });
      pagesFetched++;
      coverage = result.coverage ?? coverage;

      for (const normalized of result.listings) {
        listingsFetched++;
        const contentHash = computeContentHash(normalized);
        const previous = existing.get(normalized.sourceListingId);
        if (!previous) listingsNew++;
        else if (previous.contentHash !== contentHash) listingsUpdated++;
        else listingsUnchanged++;
        seen.add(normalized.sourceListingId);
        await upsertListing(db, { normalized, contentHash, nowIso: new Date().toISOString() });
      }

      if (!result.pagination.hasMore) break;
    }

    if (mode === "full" && seen.size > 0) {
      listingsRemoved = await deactivateListingsNotSeen(db, source.source, [...seen], new Date().toISOString());
    }

    const finishedAt = new Date().toISOString();
    const finished = await finishSyncRun(db, runRow.id, {
      status: "success",
      finishedAt,
      durationMs: Date.now() - startedMs,
      pagesFetched,
      listingsFetched,
      listingsNew,
      listingsUpdated,
      listingsUnchanged,
      listingsRemoved,
      coverage,
    });
    console.info(
      `[ingestion] ${source.source}: ${listingsFetched} fetched (${listingsNew} new, ${listingsUpdated} updated, ${listingsUnchanged} unchanged, ${listingsRemoved} removed) in ${Date.now() - startedMs}ms`,
    );
    return toSyncRunDto(finished);
  } catch (error) {
    const message = errorMessage(error);
    console.error(`[ingestion] ${source.source} failed: ${message}`);
    const finishedAt = new Date().toISOString();
    try {
      const failed = await finishSyncRun(db, runRow.id, {
        status: "failed",
        finishedAt,
        durationMs: Date.now() - startedMs,
        pagesFetched,
        listingsFetched,
        listingsNew,
        listingsUpdated,
        listingsUnchanged,
        listingsRemoved,
        errorMessage: message,
        coverage,
      });
      return toSyncRunDto(failed);
    } catch (finishError) {
      console.error(`[ingestion] could not record failure for ${source.source}:`, finishError);
      return {
        ...toSyncRunDto(runRow),
        status: "failed",
        finishedAt,
        durationMs: Date.now() - startedMs,
        pagesFetched,
        listingsFetched,
        listingsNew,
        listingsUpdated,
        listingsUnchanged,
        listingsRemoved,
        errorMessage: message,
        coverage,
      };
    }
  }
}

async function collectAll(db: Db, config: AppConfigShape, options: IngestionOptions): Promise<IngestionSummary> {
  const trigger: IngestionTrigger = options.trigger ?? "manual";
  const startedAt = new Date().toISOString();
  const runs: SyncRunDto[] = [];

  try {
    const allSources = createListingSources({
      propertyPortalUrl: config.listingPortalUrl,
      videoAppUrl: config.videoAppUrl,
      pageSize: config.ingestion.pageSize,
      rateLimitMs: config.ingestion.rateLimitMs,
      cacheTtlMs: config.ingestion.cacheTtlMs,
      onLog: logSourceEvent,
    });
    const requested = options.sources?.length
      ? allSources.filter((source) => options.sources!.includes(source.source))
      : allSources;
    const requestedMode: IngestionMode = options.mode ?? (trigger === "scheduled" ? "incremental" : "full");

    for (const source of requested) {
      runs.push(await ingestSource(db, source, { trigger, requestedMode, config }));
    }
  } catch (error) {
    // Configuration/construction errors should never crash the API or scheduled job.
    console.error("[ingestion] collection aborted:", error);
  }

  const succeeded = runs.filter((run) => run.status === "success").length;
  const failed = runs.filter((run) => run.status !== "success").length;
  const status: IngestionSummary["status"] =
    runs.length === 0 || succeeded === 0 ? "failed" : failed === 0 ? "success" : "partial";

  return {
    status,
    trigger,
    startedAt,
    finishedAt: new Date().toISOString(),
    runs,
    totalNew: runs.reduce((sum, run) => sum + run.listingsNew, 0),
    totalUpdated: runs.reduce((sum, run) => sum + run.listingsUpdated, 0),
    totalUnchanged: runs.reduce((sum, run) => sum + run.listingsUnchanged, 0),
    totalRemoved: runs.reduce((sum, run) => sum + run.listingsRemoved, 0),
  };
}

let activeRun: Promise<IngestionSummary> | null = null;

/**
 * Run the listing collector across the configured adapters. Each source is
 * isolated: one failing platform records a failed sync run and the remaining
 * sources still complete (overall status "partial"). Concurrent calls share
 * the in-flight run instead of overlapping.
 */
export function runIngestion(
  options: IngestionOptions = {},
): Effect.Effect<IngestionSummary, never, Database | AppConfig> {
  return Effect.gen(function* () {
    const { db } = yield* Database;
    const config = yield* AppConfig;
    if (activeRun) {
      return yield* Effect.promise(() => activeRun as Promise<IngestionSummary>);
    }
    const promise: Promise<IngestionSummary> = collectAll(db, config, options).finally(() => {
      if (activeRun === promise) activeRun = null;
    });
    activeRun = promise;
    return yield* Effect.promise(() => promise);
  });
}

export function isKnownListingSource(value: string): value is ListingSourceId {
  return (LISTING_SOURCE_IDS as readonly string[]).includes(value);
}
