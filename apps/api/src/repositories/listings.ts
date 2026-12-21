import { and, asc, count, desc, eq, gte, inArray, lte, notInArray, or, sql, type SQL } from "drizzle-orm";
import { listings, sourceSyncRuns, type Db, type ListingRow, type SourceSyncRunRow } from "@rentlens/db";
import type { SearchArea } from "@rentlens/shared";
import type {
  FieldProvenance,
  NormalizedAgent,
  NormalizedImage,
  NormalizedListing,
  SourceCoverage,
} from "@rentlens/listing-sources";
import { toIsoString } from "./users.js";

export interface ListingLocationDto {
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

export interface ListingProvenanceDto {
  field: string;
  sourceField: string;
  sourceValue: string | null;
  sourceUrl: string;
  note: string | null;
}

export interface ListingDto {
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
  location: ListingLocationDto;
  amenities: string[];
  images: NormalizedImage[];
  agent: NormalizedAgent;
  videoUrl: string | null;
  advertisedAt: string | null;
  sourceUpdatedAt: string | null;
  provenance: ListingProvenanceDto[];
  isActive: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  lastCheckedAt: string;
}

export interface SyncRunDto {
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
  coverage: SourceCoverage | null;
}

export interface ListingPageDto {
  listings: ListingDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  sourcesIncluded: string[];
}

export interface ListingSearchFilter {
  profileBudgetZar?: number | null;
  profileAreas?: SearchArea[] | null;
  provinceCode?: string | null;
  city?: string | null;
  suburb?: string | null;
  minPriceZar?: number | null;
  maxPriceZar?: number | null;
  bedroomsMin?: number | null;
  propertyTypes?: string[] | null;
  query?: string | null;
  includeInactive?: boolean;
  page: number;
  pageSize: number;
}

const cents = (zar: number): number => Math.round(zar * 100);
const centsToZar = (value: number | null): number | null => (value == null ? null : Math.round(value) / 100);

export function toListingDto(row: ListingRow): ListingDto {
  const agent = (row.agent ?? {}) as unknown as NormalizedAgent;
  return {
    id: row.id,
    source: row.source,
    sourceListingId: row.sourceListingId,
    sourceUrl: row.sourceUrl,
    title: row.title,
    description: row.description,
    propertyType: row.propertyType,
    priceZar: Math.round(row.priceCents / 100),
    depositZar: centsToZar(row.depositCents),
    adminFeeZar: centsToZar(row.adminFeeCents),
    otherRecurringFeesZar: centsToZar(row.otherRecurringFeesCents),
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    sizeSqm: row.sizeSqm,
    parkingSpaces: row.parkingSpaces,
    furnishing: row.furnishing,
    availableFrom: row.availableFrom,
    location: {
      provinceCode: row.provinceCode,
      province: row.province,
      municipality: row.municipality,
      city: row.city,
      suburb: row.suburb,
      streetAddress: row.streetAddress,
      latitude: row.latitude,
      longitude: row.longitude,
      resolution: row.locationResolution,
      notes: row.locationNotes ?? [],
    },
    amenities: row.amenities,
    images: (row.images ?? []) as NormalizedImage[],
    agent: {
      name: agent.name ?? "Unknown agent",
      agency: agent.agency ?? null,
      phone: agent.phone ?? null,
      email: agent.email ?? null,
      whatsapp: agent.whatsapp ?? null,
    },
    videoUrl: row.videoUrl,
    advertisedAt: row.advertisedAt ? toIsoString(row.advertisedAt) : null,
    sourceUpdatedAt: row.sourceUpdatedAt ? toIsoString(row.sourceUpdatedAt) : null,
    provenance: ((row.provenance ?? []) as FieldProvenance[]).map((entry) => ({
      field: entry.field,
      sourceField: entry.sourceField,
      sourceValue: entry.sourceValue ?? null,
      sourceUrl: entry.sourceUrl,
      note: entry.note ?? null,
    })),
    isActive: row.isActive,
    firstSeenAt: toIsoString(row.firstSeenAt),
    lastSeenAt: toIsoString(row.lastSeenAt),
    lastCheckedAt: toIsoString(row.lastCheckedAt),
  };
}

export function toSyncRunDto(row: SourceSyncRunRow): SyncRunDto {
  return {
    id: row.id,
    source: row.source,
    trigger: row.trigger,
    status: row.status,
    startedAt: toIsoString(row.startedAt),
    finishedAt: row.finishedAt ? toIsoString(row.finishedAt) : null,
    durationMs: row.durationMs,
    pagesFetched: row.pagesFetched,
    listingsFetched: row.listingsFetched,
    listingsNew: row.listingsNew,
    listingsUpdated: row.listingsUpdated,
    listingsUnchanged: row.listingsUnchanged,
    listingsRemoved: row.listingsRemoved,
    errorMessage: row.errorMessage,
    coverage: (row.coverage ?? null) as unknown as SourceCoverage | null,
  };
}

export async function createSyncRun(
  db: Db,
  input: { source: string; trigger: string; startedAt: string },
): Promise<SourceSyncRunRow> {
  const [row] = await db
    .insert(sourceSyncRuns)
    .values({ source: input.source, trigger: input.trigger, status: "running", startedAt: input.startedAt })
    .returning();
  return row;
}

export async function finishSyncRun(
  db: Db,
  id: string,
  patch: {
    status: string;
    finishedAt: string;
    durationMs: number;
    pagesFetched: number;
    listingsFetched: number;
    listingsNew: number;
    listingsUpdated: number;
    listingsUnchanged: number;
    listingsRemoved: number;
    errorMessage?: string | null;
    coverage?: SourceCoverage | null;
  },
): Promise<SourceSyncRunRow> {
  const [row] = await db
    .update(sourceSyncRuns)
    .set({
      status: patch.status,
      finishedAt: patch.finishedAt,
      durationMs: patch.durationMs,
      pagesFetched: patch.pagesFetched,
      listingsFetched: patch.listingsFetched,
      listingsNew: patch.listingsNew,
      listingsUpdated: patch.listingsUpdated,
      listingsUnchanged: patch.listingsUnchanged,
      listingsRemoved: patch.listingsRemoved,
      errorMessage: patch.errorMessage ?? null,
      coverage: (patch.coverage ?? null) as unknown as Record<string, unknown> | null,
    })
    .where(eq(sourceSyncRuns.id, id))
    .returning();
  return row;
}

export async function getListingHashesForSource(
  db: Db,
  source: string,
): Promise<Map<string, { id: string; contentHash: string }>> {
  const rows = await db
    .select({ id: listings.id, sourceListingId: listings.sourceListingId, contentHash: listings.contentHash })
    .from(listings)
    .where(eq(listings.source, source));
  return new Map(rows.map((row) => [row.sourceListingId, { id: row.id, contentHash: row.contentHash }]));
}

export async function upsertListing(
  db: Db,
  input: { normalized: NormalizedListing; contentHash: string; nowIso: string },
): Promise<void> {
  const { normalized, contentHash, nowIso } = input;
  const location = normalized.location;
  const locationSql =
    location.latitude != null && location.longitude != null
      ? sql`ST_SetSRID(ST_MakePoint(${location.longitude}, ${location.latitude}), 4326)::geography`
      : null;

  const content = {
    sourceUrl: normalized.sourceUrl,
    title: normalized.title,
    description: normalized.description,
    propertyType: normalized.propertyType,
    priceCents: cents(normalized.priceZar),
    depositCents: normalized.depositZar == null ? null : cents(normalized.depositZar),
    adminFeeCents: normalized.adminFeeZar == null ? null : cents(normalized.adminFeeZar),
    otherRecurringFeesCents: normalized.otherRecurringFeesZar == null ? null : cents(normalized.otherRecurringFeesZar),
    bedrooms: normalized.bedrooms,
    bathrooms: normalized.bathrooms,
    sizeSqm: normalized.sizeSqm,
    parkingSpaces: normalized.parkingSpaces,
    furnishing: normalized.furnishing,
    availableFrom: normalized.availableFrom,
    provinceCode: location.provinceCode,
    province: location.province,
    municipality: location.municipality,
    city: location.city,
    suburb: location.suburb,
    streetAddress: location.streetAddress,
    latitude: location.latitude,
    longitude: location.longitude,
    locationResolution: location.resolution,
    locationNotes: location.notes,
    amenities: normalized.amenities,
    images: normalized.images,
    agent: normalized.agent as unknown as Record<string, unknown>,
    videoUrl: normalized.videoUrl,
    provenance: normalized.provenance as unknown as unknown[],
    raw: normalized as unknown as Record<string, unknown>,
    contentHash,
    advertisedAt: normalized.advertisedAt,
    sourceUpdatedAt: normalized.sourceUpdatedAt,
  };

  await db
    .insert(listings)
    .values({
      source: normalized.source,
      sourceListingId: normalized.sourceListingId,
      ...content,
      location: locationSql,
      isActive: true,
      firstSeenAt: nowIso,
      lastSeenAt: nowIso,
      lastCheckedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    } as typeof listings.$inferInsert)
    .onConflictDoUpdate({
      target: [listings.source, listings.sourceListingId],
      set: {
        ...content,
        location: locationSql,
        isActive: true,
        removedAt: null,
        lastSeenAt: nowIso,
        lastCheckedAt: nowIso,
        updatedAt: nowIso,
      } as Partial<typeof listings.$inferInsert>,
    });
}

export async function deactivateListingsNotSeen(
  db: Db,
  source: string,
  seenIds: string[],
  nowIso: string,
): Promise<number> {
  if (seenIds.length === 0) return 0;
  const rows = await db
    .update(listings)
    .set({ isActive: false, removedAt: nowIso, updatedAt: nowIso })
    .where(and(eq(listings.source, source), eq(listings.isActive, true), notInArray(listings.sourceListingId, seenIds)))
    .returning({ id: listings.id });
  return rows.length;
}

export async function getLatestSyncRun(db: Db, source: string): Promise<SourceSyncRunRow | undefined> {
  const rows = await db
    .select()
    .from(sourceSyncRuns)
    .where(eq(sourceSyncRuns.source, source))
    .orderBy(desc(sourceSyncRuns.startedAt))
    .limit(1);
  return rows[0];
}

export async function getLastSuccessfulSyncRun(db: Db, source: string): Promise<SourceSyncRunRow | undefined> {
  const rows = await db
    .select()
    .from(sourceSyncRuns)
    .where(and(eq(sourceSyncRuns.source, source), eq(sourceSyncRuns.status, "success")))
    .orderBy(desc(sourceSyncRuns.finishedAt))
    .limit(1);
  return rows[0];
}

export async function listSyncRuns(
  db: Db,
  options: { source?: string | null; limit?: number } = {},
): Promise<SourceSyncRunRow[]> {
  const limit = Math.min(100, Math.max(1, options.limit ?? 20));
  const base = db.select().from(sourceSyncRuns);
  const rows = options.source
    ? await base.where(eq(sourceSyncRuns.source, options.source)).orderBy(desc(sourceSyncRuns.startedAt)).limit(limit)
    : await base.orderBy(desc(sourceSyncRuns.startedAt)).limit(limit);
  return rows;
}

export async function getActiveListingCounts(db: Db): Promise<Record<string, number>> {
  const rows = await db
    .select({ source: listings.source, active: count() })
    .from(listings)
    .where(eq(listings.isActive, true))
    .groupBy(listings.source);
  const out: Record<string, number> = {};
  for (const row of rows) out[row.source] = Number(row.active);
  return out;
}

function areaCondition(area: SearchArea): SQL | undefined {
  if (area.kind === "map_area" && area.latitude != null && area.longitude != null && area.radiusKm != null) {
    return sql`${listings.location} is not null and ST_DWithin(${listings.location}, ST_SetSRID(ST_MakePoint(${area.longitude}, ${area.latitude}), 4326)::geography, ${area.radiusKm * 1000})`;
  }
  if (!area.provinceCode) return undefined;
  const province = eq(listings.provinceCode, area.provinceCode);
  if (area.kind === "province") return province;
  if (area.kind === "municipality" && area.municipality) {
    return and(province, sql`lower(coalesce(${listings.municipality}, '')) = ${area.municipality.toLowerCase()}`);
  }
  if ((area.kind === "city" || area.kind === "town") && area.city) {
    const full = area.city.toLowerCase();
    const base = full.replace(/\s*\(.*\)\s*$/, "").trim();
    return and(
      province,
      sql`(lower(coalesce(${listings.city}, '')) = ${full} or lower(coalesce(${listings.city}, '')) = ${base})`,
    );
  }
  if (area.kind === "suburb" && area.suburb) {
    return and(
      province,
      sql`lower(coalesce(${listings.suburb}, '')) = ${area.suburb ? area.suburb.toLowerCase() : ""}`,
    );
  }
  return province;
}

export async function searchListings(db: Db, filter: ListingSearchFilter): Promise<ListingPageDto> {
  const page = Math.max(1, Math.floor(filter.page));
  const pageSize = Math.min(50, Math.max(1, Math.floor(filter.pageSize)));
  const conditions: (SQL | undefined)[] = [];

  if (!filter.includeInactive) conditions.push(eq(listings.isActive, true));

  if (filter.profileBudgetZar != null) {
    conditions.push(lte(listings.priceCents, cents(filter.profileBudgetZar)));
  }
  if (filter.profileAreas && filter.profileAreas.length > 0) {
    const areaConds = filter.profileAreas.map(areaCondition).filter((value): value is SQL => Boolean(value));
    if (areaConds.length > 0) conditions.push(or(...areaConds));
  }
  if (filter.provinceCode) conditions.push(eq(listings.provinceCode, filter.provinceCode.toUpperCase()));
  if (filter.city) conditions.push(sql`lower(coalesce(${listings.city}, '')) = ${filter.city.toLowerCase()}`);
  if (filter.suburb) conditions.push(sql`lower(coalesce(${listings.suburb}, '')) = ${filter.suburb.toLowerCase()}`);
  if (filter.minPriceZar != null) conditions.push(gte(listings.priceCents, cents(filter.minPriceZar)));
  if (filter.maxPriceZar != null) conditions.push(lte(listings.priceCents, cents(filter.maxPriceZar)));
  if (filter.bedroomsMin != null) conditions.push(gte(listings.bedrooms, filter.bedroomsMin));
  if (filter.propertyTypes && filter.propertyTypes.length > 0) {
    conditions.push(inArray(listings.propertyType, filter.propertyTypes));
  }
  if (filter.query?.trim()) {
    const pattern = `%${filter.query.trim()}%`;
    conditions.push(
      sql`(${listings.title} ilike ${pattern} or ${listings.description} ilike ${pattern} or coalesce(${listings.suburb}, '') ilike ${pattern} or coalesce(${listings.city}, '') ilike ${pattern} or coalesce(${listings.province}, '') ilike ${pattern})`,
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ value: total }] = await db.select({ value: count() }).from(listings).where(where);
  const totalCount = Number(total);
  const rows = await db
    .select()
    .from(listings)
    .where(where)
    .orderBy(desc(listings.isActive), asc(listings.priceCents), asc(listings.sourceListingId))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize);
  return {
    listings: rows.map(toListingDto),
    total: totalCount,
    page,
    pageSize,
    totalPages,
    hasMore: page * pageSize < totalCount,
    sourcesIncluded: [...new Set(rows.map((row) => row.source))],
  };
}

export async function getListingById(db: Db, id: string): Promise<ListingRow | undefined> {
  const rows = await db.select().from(listings).where(eq(listings.id, id)).limit(1);
  return rows[0];
}
