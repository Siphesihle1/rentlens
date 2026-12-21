import { createHash } from "node:crypto";
import type { NormalizedListing } from "./types.js";

/**
 * Stable hash of the material listing content, used by the collector to
 * detect changed listings on refresh. Collector-managed timestamps and
 * provenance bookkeeping are excluded.
 */
export function computeContentHash(listing: NormalizedListing): string {
  const { sourceUpdatedAt: _sourceUpdatedAt, provenance: _provenance, ...material } = listing;
  return createHash("sha256").update(JSON.stringify(material)).digest("hex");
}
