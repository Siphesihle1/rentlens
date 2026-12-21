import { PROPERTY_TYPES } from "@rentlens/shared";
import { SourceHttpClient, type HttpClientOptions } from "../http.js";
import {
  furnishingFromAmenities,
  inferPropertyType,
  parseAvailabilityText,
  parsePriceText,
  parseVideoFacts,
  parseVideoFeatures,
  resolveVideoLocation,
  slugify,
} from "../normalize.js";
import {
  ListingSourceError,
  type FieldProvenance,
  type ListingSearchQuery,
  type ListingSearchResult,
  type ListingSource,
  type ListingSourceId,
  type NormalizedListing,
  type SourceCoverage,
  type SourceHealth,
} from "../types.js";

interface RawVideoPost {
  id: string;
  slug?: string;
  caption?: string;
  hashtags?: string[];
  onScreenText?: string[];
  author?: { handle?: string; displayName?: string; verified?: boolean; avatarColor?: string };
  stats?: { likes?: number; comments?: number; shares?: number; saves?: number };
  music?: string;
  videoUrl?: string;
  posterUrl?: string;
  durationSec?: number;
  postedAt?: string | null;
  updatedAt?: string | null;
}

interface RawVideosResponse {
  source?: string;
  data?: RawVideoPost[];
  pagination?: { page: number; pageSize: number; total: number; totalPages: number; hasMore: boolean };
}

interface RawCoverageResponse {
  source?: string;
  displayName?: string;
  kind?: string;
  regions?: string[];
  totalListings?: number;
  notes?: string[];
  gaps?: string[];
  fetchedAt?: string;
}

const PROPERTY_LABELS: Record<string, string> = Object.fromEntries(
  PROPERTY_TYPES.map((propertyType) => [propertyType.code, propertyType.label]),
);

function absoluteUrl(baseUrl: string, pathOrUrl: string): string {
  try {
    return new URL(pathOrUrl, `${baseUrl.replace(/\/+$/, "")}/`).toString();
  } catch {
    return pathOrUrl;
  }
}

function provenanceValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value.length > 300 ? `${value.slice(0, 297)}...` : value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  const json = JSON.stringify(value);
  return json.length > 300 ? `${json.slice(0, 297)}...` : json;
}

const HASHTAG_AMENITIES: Record<string, string> = {
  petfriendly: "pet_friendly",
  furnished: "furnished",
  pool: "pool",
  backuppower: "backup_power",
  fibre: "fibre_ready",
  fibreready: "fibre_ready",
};

export interface VideoContentAdapterOptions {
  baseUrl: string;
  pageSize?: number;
  http?: Partial<Omit<HttpClientOptions, "baseUrl" | "source">>;
  /** Injectable clock for deterministic date parsing in tests. */
  now?: () => Date;
}

/** Adapter for the mock TikTok-style short-video platform (source id: video_content_app). */
export class VideoContentAdapter implements ListingSource {
  readonly source: ListingSourceId = "video_content_app";
  readonly displayName = "RentTok (mock)";
  readonly kind = "video_social" as const;
  private readonly baseUrl: string;
  private readonly defaultPageSize: number;
  private readonly now: () => Date;
  private readonly http: SourceHttpClient;

  constructor(options: VideoContentAdapterOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.defaultPageSize = options.pageSize ?? 20;
    this.now = options.now ?? (() => new Date());
    this.http = new SourceHttpClient({ ...options.http, baseUrl: this.baseUrl, source: this.source });
  }

  async search(query: ListingSearchQuery): Promise<ListingSearchResult> {
    const response = await this.http.getJson<RawVideosResponse>("/api/videos", {
      page: query.page ?? 1,
      pageSize: query.pageSize ?? this.defaultPageSize,
      updatedSince: query.updatedSince,
      q: query.query,
    });

    if (!response || !Array.isArray(response.data) || !response.pagination) {
      throw new ListingSourceError({
        source: this.source,
        code: "invalid_response",
        message: "video_content_app returned an unexpected videos payload",
      });
    }

    const listings: NormalizedListing[] = [];
    for (const raw of response.data) {
      const listing = this.mapVideoPost(raw);
      if (listing) listings.push(listing);
    }

    const coverage = await this.fetchCoverage().catch(() => null);
    return {
      source: this.source,
      listings,
      pagination: response.pagination,
      coverage,
      fetchedAt: new Date().toISOString(),
    };
  }

  async getListing(externalId: string): Promise<NormalizedListing | null> {
    try {
      const response = await this.http.getJson<{ data?: RawVideoPost }>(
        `/api/videos/${encodeURIComponent(externalId)}`,
      );
      return response?.data ? this.mapVideoPost(response.data) : null;
    } catch (error) {
      if (error instanceof ListingSourceError && error.code === "not_found") return null;
      throw error;
    }
  }

  async fetchCoverage(): Promise<SourceCoverage> {
    const response = await this.http.getJson<RawCoverageResponse>("/api/coverage");
    return {
      source: this.source,
      displayName: response.displayName ?? this.displayName,
      kind: this.kind,
      regions: response.regions ?? [],
      totalListings: response.totalListings ?? 0,
      notes: response.notes ?? [],
      gaps: response.gaps ?? [],
      fetchedAt: response.fetchedAt ?? new Date().toISOString(),
    };
  }

  async healthCheck(): Promise<SourceHealth> {
    const checkedAt = new Date().toISOString();
    try {
      await this.http.getJson<{ status?: string }>("/api/health");
      return { source: this.source, ok: true, checkedAt };
    } catch (error) {
      return {
        source: this.source,
        ok: false,
        checkedAt,
        detail: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Extract a rental listing from a video post's on-screen overlays and caption.
   * Returns null when no monthly price can be found (not a rental listing).
   */
  mapVideoPost(raw: RawVideoPost): NormalizedListing | null {
    const lines = (raw.onScreenText ?? []).map((line) => line.trim()).filter(Boolean);
    const caption = raw.caption ?? "";
    const hashtags = raw.hashtags ?? [];

    const priceLine = lines.find((line) => parsePriceText(line) !== null) ?? null;
    const priceZar = parsePriceText(priceLine ?? caption);
    if (priceZar === null) return null;

    const factsLine =
      lines.find((line) => /(\d+\s*(?:bed|bedroom)|studio)/i.test(line) && /bath/i.test(line)) ??
      lines.find((line) => /(\d+\s*(?:bed|bedroom)|studio)/i.test(line)) ??
      null;
    const facts = parseVideoFacts(factsLine ?? caption);
    const availabilityLine = lines.find((line) => /^available\b/i.test(line)) ?? null;
    const remaining = lines.filter((line) => line !== priceLine && line !== factsLine && line !== availabilityLine);
    const locationLine = remaining[0] ?? "";
    const featuresLine = remaining[1] ?? "";

    const location = resolveVideoLocation(locationLine, hashtags);
    const featureCodes = parseVideoFeatures(featuresLine);
    const hashtagAmenities = hashtags
      .map((tag) => HASHTAG_AMENITIES[slugify(tag)])
      .filter((code): code is string => Boolean(code));
    const amenities = [...new Set([...featureCodes, ...hashtagAmenities])];
    const furnishing = furnishingFromAmenities(amenities);
    const propertyType = inferPropertyType(`${factsLine ?? ""} ${caption}`);
    const availability = parseAvailabilityText(availabilityLine ?? "", this.now());

    const placeName = location.suburb ?? location.city ?? locationLine.split(",")[0]?.trim() ?? "South Africa";
    const propertyLabel = PROPERTY_LABELS[propertyType] ?? "Apartment";
    const title =
      propertyType === "studio" || facts.bedrooms === 0
        ? `Studio apartment in ${placeName}`
        : `${facts.bedrooms ?? "?"}-Bed ${propertyLabel} in ${placeName}`;

    const sourceUrl = absoluteUrl(this.baseUrl, `/video/${raw.id}`);
    const videoUrl = raw.videoUrl ? absoluteUrl(this.baseUrl, raw.videoUrl) : null;
    const posterUrl = raw.posterUrl ? absoluteUrl(this.baseUrl, raw.posterUrl) : null;
    const author = raw.author ?? {};

    const provenance: FieldProvenance[] = [];
    const add = (field: string, sourceField: string, value: unknown, note?: string) => {
      provenance.push({
        field,
        sourceField,
        sourceUrl,
        sourceValue: provenanceValue(value),
        ...(note ? { note } : {}),
      });
    };
    const lineField = (line: string | null) => {
      if (!line) return "caption";
      const index = lines.indexOf(line);
      return index >= 0 ? `onScreenText[${index}]` : "caption";
    };

    add("title", "derived", title, "Derived from the on-screen facts and location overlays.");
    add("description", "caption", caption);
    add("propertyType", "derived", propertyType, "Inferred from overlay text and caption.");
    add("priceZar", lineField(priceLine), priceLine ?? caption, "Extracted from the on-screen price overlay.");
    add("depositZar", "not_published", null, "Not published on the video platform — treated as unknown.");
    add("adminFeeZar", "not_published", null, "Not published on the video platform — treated as unknown.");
    add("otherRecurringFeesZar", "not_published", null, "Not published on the video platform — treated as unknown.");
    add("bedrooms", lineField(factsLine), factsLine, "Parsed from the on-screen facts overlay.");
    add("bathrooms", lineField(factsLine), factsLine, "Parsed from the on-screen facts overlay.");
    add("sizeSqm", lineField(factsLine), factsLine, "Parsed from the on-screen facts overlay.");
    add("furnishing", lineField(featuresLine), featuresLine, "Inferred from listed features and hashtags.");
    add("availableFrom", lineField(availabilityLine), availabilityLine, availability.note ?? undefined);
    add(
      "location",
      `${lineField(locationLine)} + hashtags`,
      locationLine,
      location.notes.join(" ") || "Resolved from on-screen location text and hashtags; no street address published.",
    );
    add("streetAddress", "not_published", null, "No street address published on the video platform.");
    add("amenities", lineField(featuresLine), featuresLine);
    add("images", "posterUrl", raw.posterUrl ?? null);
    add("videoUrl", "videoUrl", raw.videoUrl ?? null);
    add("agent", "author", author, "Creator profile only — no agency contact details published.");
    add("advertisedAt", "postedAt", raw.postedAt ?? null);
    add("sourceUpdatedAt", "updatedAt", raw.updatedAt ?? null);

    return {
      source: this.source,
      sourceListingId: raw.id,
      sourceUrl,
      title,
      description: caption,
      propertyType,
      priceZar,
      depositZar: null,
      adminFeeZar: null,
      otherRecurringFeesZar: null,
      bedrooms: facts.bedrooms,
      bathrooms: facts.bathrooms,
      sizeSqm: facts.sizeSqm,
      parkingSpaces: null,
      furnishing,
      availableFrom: availability.availableFrom,
      location,
      amenities,
      images: posterUrl ? [{ url: posterUrl, alt: `${title} — video poster` }] : [],
      agent: {
        name: author.displayName?.trim() || author.handle?.trim() || "Unknown creator",
        agency: null,
        phone: null,
        email: null,
        whatsapp: null,
      },
      videoUrl,
      advertisedAt: raw.postedAt ?? null,
      sourceUpdatedAt: raw.updatedAt ?? null,
      provenance,
    };
  }
}
