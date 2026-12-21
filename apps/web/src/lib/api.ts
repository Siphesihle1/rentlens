import type {
  LoginRequest,
  ParseDescriptionResponse,
  RegisterRequest,
  SearchProfile,
  SearchProfileInput,
  User,
} from "@rentlens/shared";
import {
  CREATE_PROFILE_MUTATION,
  DELETE_PROFILE_MUTATION,
  LISTINGS_QUERY,
  LISTING_SOURCES_QUERY,
  ME_QUERY,
  PARSE_DESCRIPTION_MUTATION,
  PROFILES_QUERY,
  PROFILE_QUERY,
  REFRESH_LISTINGS_MUTATION,
  UPDATE_PROFILE_MUTATION,
} from "./graphql-documents";

export interface ListingLocation {
  provinceCode: string | null;
  province: string | null;
  municipality: string | null;
  city: string | null;
  suburb: string | null;
  streetAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  resolution: string;
  notes: string[];
}

export interface ListingProvenanceEntry {
  field: string;
  sourceField: string;
  sourceValue: string | null;
  sourceUrl: string;
  note: string | null;
}

export interface CollectedListing {
  id: string;
  source: string;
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
  furnishing: string | null;
  availableFrom: string | null;
  location: ListingLocation;
  amenities: string[];
  images: { url: string; alt: string | null }[];
  agent: { name: string; agency: string | null; phone: string | null; email: string | null; whatsapp: string | null };
  videoUrl: string | null;
  advertisedAt: string | null;
  sourceUpdatedAt: string | null;
  provenance: ListingProvenanceEntry[];
  isActive: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  lastCheckedAt: string;
}

export interface ListingPage {
  listings: CollectedListing[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  sourcesIncluded: string[];
  coverageNotes: string[];
}

export interface SourceCoverageInfo {
  source: string;
  displayName: string;
  kind: string;
  regions: string[];
  totalListings: number;
  notes: string[];
  gaps: string[];
  fetchedAt: string;
}

export interface SourceSyncRunInfo {
  id: string;
  source: string;
  trigger: string;
  status: string;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  pagesFetched: number;
  listingsFetched: number;
  listingsNew: number;
  listingsUpdated: number;
  listingsUnchanged: number;
  listingsRemoved: number;
  errorMessage: string | null;
  coverage: SourceCoverageInfo | null;
}

export interface ListingSourceStatusInfo {
  source: string;
  displayName: string;
  kind: string;
  activeListings: number;
  lastRun: SourceSyncRunInfo | null;
  lastSuccessfulRun: SourceSyncRunInfo | null;
  coverage: SourceCoverageInfo | null;
  gaps: string[];
}

export interface IngestionSummaryInfo {
  status: string;
  trigger: string;
  startedAt: string;
  finishedAt: string;
  runs: SourceSyncRunInfo[];
  totalNew: number;
  totalUpdated: number;
  totalUnchanged: number;
  totalRemoved: number;
}

export interface ListingsQueryInput {
  profileId?: string;
  page?: number;
  pageSize?: number;
  provinceCode?: string;
  city?: string;
  suburb?: string;
  minPriceZar?: number;
  maxPriceZar?: number;
  bedroomsMin?: number;
  propertyTypes?: string[];
  query?: string;
  includeInactive?: boolean;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fields?: Record<string, string[]>;

  constructor(message: string, status: number, code?: string, fields?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const STATUS_BY_CODE: Record<string, number> = {
  BAD_USER_INPUT: 400,
  GRAPHQL_VALIDATION_FAILED: 400,
  GRAPHQL_PARSE_FAILED: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  SERVICE_UNAVAILABLE: 503,
  INTERNAL_SERVER_ERROR: 500,
};

interface GraphQLErrorPayload {
  message?: string;
  extensions?: {
    code?: string;
    fields?: Record<string, string[]>;
  };
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: GraphQLErrorPayload[];
}

export interface GraphQLRequestOptions {
  signal?: AbortSignal;
  /** Defaults to /api/graphql (same-origin, proxied to the Effect API). */
  endpoint?: string;
  headers?: Record<string, string>;
}

/**
 * Minimal GraphQL client. Errors are normalised into ApiError with an
 * HTTP-like status derived from `extensions.code`, so UI code can keep
 * branching on `err.status` (401 → redirect to login, 404 → not found, …).
 */
export async function graphqlRequest<T>(
  query: string,
  variables: Record<string, unknown> = {},
  options: GraphQLRequestOptions = {},
): Promise<T> {
  const endpoint = options.endpoint ?? "/api/graphql";
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...options.headers,
      },
      body: JSON.stringify({ query, variables }),
      credentials: "same-origin",
      signal: options.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Can't reach the RentLens server. Check your connection and try again.", 0);
  }

  const text = await response.text();
  let payload: GraphQLResponse<T> | null = null;
  if (text) {
    try {
      payload = JSON.parse(text) as GraphQLResponse<T>;
    } catch {
      payload = null;
    }
  }

  const gqlError = payload?.errors?.[0];
  if (gqlError) {
    const code = gqlError.extensions?.code;
    const status = response.ok ? ((code ? STATUS_BY_CODE[code] : undefined) ?? 500) : response.status;
    throw new ApiError(gqlError.message || "Request failed", status, code, gqlError.extensions?.fields);
  }

  if (!response.ok) {
    throw new ApiError(`Request failed (${response.status})`, response.status);
  }
  if (!payload || payload.data === undefined) {
    throw new ApiError("The server returned an unexpected response.", 502);
  }
  return payload.data;
}

/**
 * Auth mutations go through the Next.js BFF route handlers so the session token
 * is stored in an HttpOnly first-party cookie (never exposed to browser JS).
 * Those handlers execute the GraphQL login/register mutations upstream.
 */
async function postAuth(path: "/api/auth/login" | "/api/auth/register", body: unknown): Promise<{ user: User }> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Can't reach the RentLens server. Check your connection and try again.", 0);
  }
  const text = await response.text();
  let payload: { user?: User; message?: string; fields?: Record<string, string[]> } | null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok || !payload?.user) {
    throw new ApiError(
      payload?.message ?? `Request failed (${response.status})`,
      response.status,
      undefined,
      payload?.fields,
    );
  }
  return { user: payload.user };
}

/**
 * Typed operations against the RentLens GraphQL API. Pages/components call
 * these instead of hand-writing query strings.
 */
export const api = {
  me: async (signal?: AbortSignal): Promise<User> => {
    const data = await graphqlRequest<{ me: User }>(ME_QUERY, {}, { signal });
    return data.me;
  },

  login: (input: LoginRequest): Promise<{ user: User }> => postAuth("/api/auth/login", input),

  register: (input: RegisterRequest): Promise<{ user: User }> => postAuth("/api/auth/register", input),

  listProfiles: async (signal?: AbortSignal): Promise<SearchProfile[]> => {
    const data = await graphqlRequest<{ searchProfiles: SearchProfile[] }>(PROFILES_QUERY, {}, { signal });
    return data.searchProfiles;
  },

  getProfile: async (id: string): Promise<SearchProfile> => {
    const data = await graphqlRequest<{ searchProfile: SearchProfile | null }>(PROFILE_QUERY, { id });
    if (!data.searchProfile) {
      throw new ApiError("Search profile not found", 404, "NOT_FOUND");
    }
    return data.searchProfile;
  },

  createProfile: async (input: SearchProfileInput): Promise<SearchProfile> => {
    const data = await graphqlRequest<{ createSearchProfile: SearchProfile }>(CREATE_PROFILE_MUTATION, { input });
    return data.createSearchProfile;
  },

  updateProfile: async (id: string, input: SearchProfileInput): Promise<SearchProfile> => {
    const data = await graphqlRequest<{ updateSearchProfile: SearchProfile }>(UPDATE_PROFILE_MUTATION, { id, input });
    return data.updateSearchProfile;
  },

  deleteProfile: async (id: string): Promise<{ ok: boolean; id: string }> => {
    const data = await graphqlRequest<{ deleteSearchProfile: { ok: boolean; id: string } }>(DELETE_PROFILE_MUTATION, {
      id,
    });
    return data.deleteSearchProfile;
  },

  parseDescription: async (description: string): Promise<ParseDescriptionResponse> => {
    const data = await graphqlRequest<{ parseSearchDescription: ParseDescriptionResponse }>(
      PARSE_DESCRIPTION_MUTATION,
      { description },
    );
    return data.parseSearchDescription;
  },

  listingSources: async (signal?: AbortSignal): Promise<ListingSourceStatusInfo[]> => {
    const data = await graphqlRequest<{ listingSources: ListingSourceStatusInfo[] }>(
      LISTING_SOURCES_QUERY,
      {},
      { signal },
    );
    return data.listingSources;
  },

  listings: async (input: ListingsQueryInput = {}, signal?: AbortSignal): Promise<ListingPage> => {
    const data = await graphqlRequest<{ listings: ListingPage }>(LISTINGS_QUERY, { input }, { signal });
    return data.listings;
  },

  refreshListings: async (
    options: { sources?: string[]; mode?: "full" | "incremental" } = {},
  ): Promise<IngestionSummaryInfo> => {
    const data = await graphqlRequest<{ refreshListings: IngestionSummaryInfo }>(REFRESH_LISTINGS_MUTATION, {
      sources: options.sources ?? null,
      mode: options.mode ?? "full",
    });
    return data.refreshListings;
  },
};
