import { normalizeAmenityLabels, resolveNormalizedLocation } from "../normalize.js";
import { SourceHttpClient, type HttpClientOptions } from "../http.js";
import {
  ListingSourceError,
  type FieldProvenance,
  type ListingSearchQuery,
  type ListingSearchResult,
  type ListingSource,
  type ListingSourceId,
  type NormalizedAgent,
  type NormalizedListing,
  type SourceCoverage,
  type SourceHealth,
} from "../types.js";

interface RawPortalAddress {
  provinceCode?: string;
  province?: string;
  municipality?: string;
  city?: string;
  suburb?: string;
  streetAddress?: string;
  latitude?: number;
  longitude?: number;
}

interface RawPortalListing {
  id: string;
  slug?: string;
  title: string;
  propertyType?: string;
  priceZar: number;
  depositZar?: number | null;
  adminFeeZar?: number | null;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  sizeSqm?: number | null;
  furnishing?: string | null;
  availableFrom?: string | null;
  address?: RawPortalAddress;
  amenities?: string[];
  description?: string;
  images?: string[];
  agent?: { name?: string; agency?: string; phone?: string; email?: string; whatsapp?: string };
  listedAt?: string | null;
  updatedAt?: string | null;
  sourcePath?: string;
}

interface RawPortalListingsResponse {
  source?: string;
  data?: RawPortalListing[];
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

function asFurnishing(value: string | null | undefined): NormalizedListing["furnishing"] {
  if (value === "furnished" || value === "semi_furnished" || value === "unfurnished") return value;
  return null;
}

export interface PropertyPortalAdapterOptions {
  baseUrl: string;
  pageSize?: number;
  http?: Partial<Omit<HttpClientOptions, "baseUrl" | "source">>;
}

/** Adapter for the mock Rental Property-style portal (source id: property_portal). */
export class PropertyPortalAdapter implements ListingSource {
  readonly source: ListingSourceId = "property_portal";
  readonly displayName = "Rental Property (mock)";
  readonly kind = "property_portal" as const;
  private readonly baseUrl: string;
  private readonly defaultPageSize: number;
  private readonly http: SourceHttpClient;

  constructor(options: PropertyPortalAdapterOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.defaultPageSize = options.pageSize ?? 20;
    this.http = new SourceHttpClient({ ...options.http, baseUrl: this.baseUrl, source: this.source });
  }

  async search(query: ListingSearchQuery): Promise<ListingSearchResult> {
    const response = await this.http.getJson<RawPortalListingsResponse>("/api/listings", {
      page: query.page ?? 1,
      pageSize: query.pageSize ?? this.defaultPageSize,
      province: query.provinceCode,
      municipality: query.municipality,
      city: query.city,
      suburb: query.suburb,
      minPrice: query.minPriceZar,
      maxPrice: query.maxPriceZar,
      bedroomsMin: query.bedroomsMin,
      bedroomsMax: query.bedroomsMax,
      propertyType: query.propertyTypes?.join(","),
      updatedSince: query.updatedSince,
      q: query.query,
      lat: query.latitude,
      lng: query.longitude,
      radiusKm: query.radiusKm,
    });

    if (!response || !Array.isArray(response.data) || !response.pagination) {
      throw new ListingSourceError({
        source: this.source,
        code: "invalid_response",
        message: "property_portal returned an unexpected listings payload",
      });
    }

    const coverage = await this.fetchCoverage().catch(() => null);
    return {
      source: this.source,
      listings: response.data.map((raw) => this.mapListing(raw)),
      pagination: response.pagination,
      coverage,
      fetchedAt: new Date().toISOString(),
    };
  }

  async getListing(externalId: string): Promise<NormalizedListing | null> {
    try {
      const response = await this.http.getJson<{ data?: RawPortalListing }>(
        `/api/listings/${encodeURIComponent(externalId)}`,
      );
      return response?.data ? this.mapListing(response.data) : null;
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

  /** Map a raw portal listing into the canonical NormalizedListing shape. */
  mapListing(raw: RawPortalListing): NormalizedListing {
    const sourcePath = raw.sourcePath ?? `/listing/${raw.id}`;
    const sourceUrl = absoluteUrl(this.baseUrl, sourcePath);
    const address = raw.address ?? {};
    const location = resolveNormalizedLocation({
      provinceCode: address.provinceCode,
      province: address.province,
      municipality: address.municipality,
      city: address.city,
      suburb: address.suburb,
      streetAddress: address.streetAddress ?? null,
      latitude: address.latitude ?? null,
      longitude: address.longitude ?? null,
    });

    const amenities = normalizeAmenityLabels(raw.amenities ?? []);
    const images = (raw.images ?? []).map((image) => ({
      url: absoluteUrl(this.baseUrl, image),
      alt: `${raw.title} — photo`,
    }));
    const agent: NormalizedAgent = {
      name: raw.agent?.name?.trim() || "Unknown agent",
      agency: raw.agent?.agency?.trim() || null,
      phone: raw.agent?.phone?.trim() || null,
      email: raw.agent?.email?.trim() || null,
      whatsapp: raw.agent?.whatsapp?.trim() || null,
    };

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
    add("title", "title", raw.title);
    add("description", "description", raw.description ?? "");
    add("propertyType", "propertyType", raw.propertyType ?? "other");
    add("priceZar", "priceZar", raw.priceZar);
    add(
      "depositZar",
      "depositZar",
      raw.depositZar ?? null,
      raw.depositZar == null ? "Not published by source." : undefined,
    );
    add(
      "adminFeeZar",
      "adminFeeZar",
      raw.adminFeeZar ?? null,
      raw.adminFeeZar == null ? "Not published by source." : undefined,
    );
    add("otherRecurringFeesZar", "fees", null, "Source does not publish other recurring fees separately.");
    add("bedrooms", "bedrooms", raw.bedrooms ?? null);
    add("bathrooms", "bathrooms", raw.bathrooms ?? null);
    add("sizeSqm", "sizeSqm", raw.sizeSqm ?? null);
    add("parkingSpaces", "parkingSpaces", raw.parkingSpaces ?? null);
    add("furnishing", "furnishing", raw.furnishing ?? null);
    add("availableFrom", "availableFrom", raw.availableFrom ?? null);
    add("location", "address", address);
    add("amenities", "amenities", raw.amenities ?? []);
    add("images", "images", raw.images ?? []);
    add("agent", "agent", raw.agent ?? null);
    add("advertisedAt", "listedAt", raw.listedAt ?? null);
    add("sourceUpdatedAt", "updatedAt", raw.updatedAt ?? null);

    return {
      source: this.source,
      sourceListingId: raw.id,
      sourceUrl,
      title: raw.title,
      description: raw.description ?? "",
      propertyType: raw.propertyType ?? "other",
      priceZar: Math.round(Number(raw.priceZar)),
      depositZar: raw.depositZar == null ? null : Math.round(Number(raw.depositZar)),
      adminFeeZar: raw.adminFeeZar == null ? null : Math.round(Number(raw.adminFeeZar)),
      otherRecurringFeesZar: null,
      bedrooms: raw.bedrooms ?? null,
      bathrooms: raw.bathrooms ?? null,
      sizeSqm: raw.sizeSqm ?? null,
      parkingSpaces: raw.parkingSpaces ?? null,
      furnishing: asFurnishing(raw.furnishing),
      availableFrom: raw.availableFrom ?? null,
      location,
      amenities,
      images,
      agent,
      videoUrl: null,
      advertisedAt: raw.listedAt ?? null,
      sourceUpdatedAt: raw.updatedAt ?? null,
      provenance,
    };
  }
}
