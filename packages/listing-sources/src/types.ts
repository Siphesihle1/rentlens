import type { SaProvinceCode } from "@rentlens/shared";

export const LISTING_SOURCE_IDS = ["property_portal", "video_content_app"] as const;
export type ListingSourceId = (typeof LISTING_SOURCE_IDS)[number];
export type ListingSourceKind = "property_portal" | "video_social";

export interface ListingSearchQuery {
  page?: number;
  pageSize?: number;
  provinceCode?: SaProvinceCode | string;
  municipality?: string;
  city?: string;
  suburb?: string;
  minPriceZar?: number;
  maxPriceZar?: number;
  bedroomsMin?: number;
  bedroomsMax?: number;
  propertyTypes?: string[];
  /** Incremental refresh: only listings updated at/after this ISO timestamp. */
  updatedSince?: string;
  query?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
}

export interface NormalizedImage {
  url: string;
  alt: string | null;
}

export interface NormalizedAgent {
  name: string;
  agency: string | null;
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
}

export interface NormalizedLocation {
  provinceCode: SaProvinceCode | null;
  province: string | null;
  municipality: string | null;
  city: string | null;
  suburb: string | null;
  streetAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  resolution: "exact" | "approximate" | "unresolved";
  notes: string[];
}

/** Traces a normalised field back to where it came from on the source platform. */
export interface FieldProvenance {
  field: string;
  sourceField: string;
  sourceUrl: string;
  sourceValue: string | null;
  note?: string;
}

export type Furnishing = "furnished" | "semi_furnished" | "unfurnished";

/** The canonical listing shape every source adapter produces. */
export interface NormalizedListing {
  source: ListingSourceId;
  sourceListingId: string;
  sourceUrl: string;
  title: string;
  description: string;
  propertyType: string;
  priceZar: number;
  depositZar: number | null;
  adminFeeZar: number | null;
  otherRecurringFeesZar: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sizeSqm: number | null;
  parkingSpaces: number | null;
  furnishing: Furnishing | null;
  availableFrom: string | null;
  location: NormalizedLocation;
  amenities: string[];
  images: NormalizedImage[];
  agent: NormalizedAgent;
  videoUrl: string | null;
  /** Date advertised/published by the source (independent of collector timestamps). */
  advertisedAt: string | null;
  sourceUpdatedAt: string | null;
  provenance: FieldProvenance[];
}

export interface SourceCoverage {
  source: ListingSourceId;
  displayName: string;
  kind: ListingSourceKind;
  regions: string[];
  totalListings: number;
  notes: string[];
  gaps: string[];
  fetchedAt: string;
}

export interface ListingPageInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface ListingSearchResult {
  source: ListingSourceId;
  listings: NormalizedListing[];
  pagination: ListingPageInfo;
  coverage: SourceCoverage | null;
  fetchedAt: string;
}

export interface SourceHealth {
  source: ListingSourceId;
  ok: boolean;
  checkedAt: string;
  detail?: string;
}

/**
 * Unified interface implemented by every listing source adapter. The listing
 * collector only depends on this interface, so new platforms can be added by
 * writing another adapter.
 */
export interface ListingSource {
  readonly source: ListingSourceId;
  readonly displayName: string;
  readonly kind: ListingSourceKind;
  search(query: ListingSearchQuery): Promise<ListingSearchResult>;
  getListing?(externalId: string): Promise<NormalizedListing | null>;
  fetchCoverage(): Promise<SourceCoverage>;
  healthCheck(): Promise<SourceHealth>;
}

export type ListingSourceErrorCode = "network_error" | "http_error" | "invalid_response" | "not_found" | "rate_limited";

export class ListingSourceError extends Error {
  readonly source: ListingSourceId;
  readonly code: ListingSourceErrorCode;
  readonly retryable: boolean;
  readonly status?: number;

  constructor(options: {
    source: ListingSourceId;
    code: ListingSourceErrorCode;
    message: string;
    retryable?: boolean;
    status?: number;
    cause?: unknown;
  }) {
    super(options.message, { cause: options.cause });
    this.name = "ListingSourceError";
    this.source = options.source;
    this.code = options.code;
    this.retryable = options.retryable ?? false;
    this.status = options.status;
  }
}

export interface ListingSourceLogEvent {
  source: ListingSourceId | string;
  level: "info" | "warn" | "error";
  message: string;
  meta?: Record<string, unknown>;
}
