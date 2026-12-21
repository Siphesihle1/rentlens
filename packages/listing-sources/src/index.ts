export * from "./types.js";
export * from "./http.js";
export * from "./normalize.js";
export * from "./hash.js";
export * from "./adapters/property-portal.js";
export * from "./adapters/video-content.js";

import { PropertyPortalAdapter } from "./adapters/property-portal.js";
import { VideoContentAdapter } from "./adapters/video-content.js";
import type { ListingSource, ListingSourceLogEvent } from "./types.js";

export interface CreateListingSourcesOptions {
  propertyPortalUrl: string;
  videoAppUrl: string;
  pageSize?: number;
  rateLimitMs?: number;
  cacheTtlMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  fetchImpl?: typeof fetch;
  onLog?: (event: ListingSourceLogEvent) => void;
  now?: () => Date;
}

/** Build the configured listing source adapters (one per mock platform). */
export function createListingSources(options: CreateListingSourcesOptions): ListingSource[] {
  const http = {
    rateLimitMs: options.rateLimitMs,
    cacheTtlMs: options.cacheTtlMs,
    maxRetries: options.maxRetries,
    retryBaseDelayMs: options.retryBaseDelayMs,
    fetchImpl: options.fetchImpl,
    onLog: options.onLog,
  };
  return [
    new PropertyPortalAdapter({ baseUrl: options.propertyPortalUrl, pageSize: options.pageSize, http }),
    new VideoContentAdapter({
      baseUrl: options.videoAppUrl,
      pageSize: options.pageSize,
      http,
      now: options.now,
    }),
  ];
}
