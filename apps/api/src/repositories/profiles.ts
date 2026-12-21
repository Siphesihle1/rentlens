import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import {
  type Db,
  searchProfileAreas,
  searchProfiles,
  type SearchProfileAreaRow,
  type SearchProfileRow,
} from "@rentlens/db";
import type {
  AmenityCode,
  Dealbreaker,
  PropertyTypeCode,
  SaProvinceCode,
  SearchArea,
  SearchProfile,
  SearchProfileInput,
} from "@rentlens/shared";
import { NotFoundError } from "../errors.js";
import { toIsoString } from "./users.js";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

function areaRowToArea(row: SearchProfileAreaRow): SearchArea {
  return {
    kind: row.kind,
    label: row.label,
    provinceCode: (row.provinceCode as SaProvinceCode | null) ?? null,
    municipality: row.municipality,
    city: row.city,
    suburb: row.suburb,
    latitude: row.latitude,
    longitude: row.longitude,
    radiusKm: row.radiusKm,
  };
}

export function rowToSearchProfile(row: SearchProfileRow, areaRows: SearchProfileAreaRow[]): SearchProfile {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    areas: [...areaRows].sort((a, b) => a.position - b.position).map(areaRowToArea),
    budgetMaxZar: Math.round(row.budgetMaxCents / 100),
    bedroomsMin: row.bedroomsMin,
    bedroomsMax: row.bedroomsMax,
    bathroomsMin: row.bathroomsMin,
    bathroomsMax: row.bathroomsMax,
    propertyTypes: row.propertyTypes as PropertyTypeCode[],
    moveInDate: row.moveInDate,
    requiredAmenities: row.requiredAmenities as AmenityCode[],
    preferredAmenities: row.preferredAmenities as AmenityCode[],
    dealbreakers: row.dealbreakers as Dealbreaker[],
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

function profileValues(input: SearchProfileInput) {
  return {
    name: input.name.trim(),
    description: input.description?.trim() || null,
    budgetMaxCents: Math.round(input.budgetMaxZar * 100),
    bedroomsMin: input.bedroomsMin,
    bedroomsMax: input.bedroomsMax,
    bathroomsMin: input.bathroomsMin,
    bathroomsMax: input.bathroomsMax,
    propertyTypes: input.propertyTypes,
    moveInDate: input.moveInDate,
    requiredAmenities: input.requiredAmenities,
    preferredAmenities: input.preferredAmenities,
    dealbreakers: input.dealbreakers,
  };
}

async function insertAreas(tx: Tx, profileId: string, areas: SearchArea[]): Promise<void> {
  if (areas.length === 0) return;
  const values = areas.map((area, index) => ({
    profileId,
    position: index,
    kind: area.kind,
    label: area.label,
    provinceCode: area.provinceCode,
    municipality: area.municipality,
    city: area.city,
    suburb: area.suburb,
    latitude: area.latitude,
    longitude: area.longitude,
    radiusKm: area.radiusKm,
    location:
      area.latitude != null && area.longitude != null
        ? sql`ST_SetSRID(ST_MakePoint(${area.longitude}, ${area.latitude}), 4326)::geography`
        : null,
  }));
  await tx.insert(searchProfileAreas).values(values as (typeof searchProfileAreas.$inferInsert)[]);
}

async function loadProfile(db: Db | Tx, userId: string, profileId: string): Promise<SearchProfile> {
  const rows = await db
    .select()
    .from(searchProfiles)
    .where(and(eq(searchProfiles.id, profileId), eq(searchProfiles.userId, userId)))
    .limit(1);
  const profile = rows[0];
  if (!profile) throw new NotFoundError({ message: "Search profile not found" });
  const areas = await db
    .select()
    .from(searchProfileAreas)
    .where(eq(searchProfileAreas.profileId, profileId))
    .orderBy(asc(searchProfileAreas.position));
  return rowToSearchProfile(profile, areas);
}

export async function listProfiles(db: Db, userId: string): Promise<SearchProfile[]> {
  const rows = await db
    .select()
    .from(searchProfiles)
    .where(and(eq(searchProfiles.userId, userId), eq(searchProfiles.status, "active")))
    .orderBy(desc(searchProfiles.updatedAt));
  if (rows.length === 0) return [];
  const areaRows = await db
    .select()
    .from(searchProfileAreas)
    .where(
      inArray(
        searchProfileAreas.profileId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(searchProfileAreas.position));
  const byProfile = new Map<string, SearchProfileAreaRow[]>();
  for (const area of areaRows) {
    const list = byProfile.get(area.profileId) ?? [];
    list.push(area);
    byProfile.set(area.profileId, list);
  }
  return rows.map((row) => rowToSearchProfile(row, byProfile.get(row.id) ?? []));
}

export async function getProfile(db: Db, userId: string, profileId: string): Promise<SearchProfile> {
  return loadProfile(db, userId, profileId);
}

export async function createProfile(db: Db, userId: string, input: SearchProfileInput): Promise<SearchProfile> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(searchProfiles)
      .values({ userId, ...profileValues(input) })
      .returning();
    await insertAreas(tx, row.id, input.areas);
    return loadProfile(tx, userId, row.id);
  });
}

export async function updateProfile(
  db: Db,
  userId: string,
  profileId: string,
  input: SearchProfileInput,
): Promise<SearchProfile> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(searchProfiles)
      .set({ ...profileValues(input), updatedAt: new Date().toISOString() })
      .where(and(eq(searchProfiles.id, profileId), eq(searchProfiles.userId, userId)))
      .returning();
    if (!row) throw new NotFoundError({ message: "Search profile not found" });
    await tx.delete(searchProfileAreas).where(eq(searchProfileAreas.profileId, profileId));
    await insertAreas(tx, profileId, input.areas);
    return loadProfile(tx, userId, profileId);
  });
}

export async function deleteProfile(db: Db, userId: string, profileId: string): Promise<void> {
  const rows = await db
    .delete(searchProfiles)
    .where(and(eq(searchProfiles.id, profileId), eq(searchProfiles.userId, userId)))
    .returning({ id: searchProfiles.id });
  if (rows.length === 0) throw new NotFoundError({ message: "Search profile not found" });
}
