import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { Dealbreaker } from "@rentlens/shared";

/** PostGIS geography(Point,4326) — used for radius and spatial queries. */
export const geographyPoint = customType<{ data: string; driverData: string }>({
  dataType() {
    return "geography(Point,4326)";
  },
});

/** pgvector embedding column (dimension-less so providers can change). */
export const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return "vector";
  },
  toDriver(value: number[]): string {
    return `[${value.join(",")}]`;
  },
  fromDriver(value: unknown): number[] {
    if (typeof value !== "string") return [];
    return JSON.parse(value) as number[];
  },
});

export const areaKindEnum = pgEnum("area_kind", ["province", "municipality", "city", "town", "suburb", "map_area"]);

export const profileStatusEnum = pgEnum("profile_status", ["active", "archived"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_lower_unique").on(sql`lower(${table.email})`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ],
);

export const searchProfiles = pgTable(
  "search_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** Original natural-language brief, retained as provenance. */
    description: text("description"),
    budgetMaxCents: integer("budget_max_cents").notNull(),
    bedroomsMin: smallint("bedrooms_min").notNull().default(0),
    bedroomsMax: smallint("bedrooms_max"),
    bathroomsMin: doublePrecision("bathrooms_min").notNull().default(0),
    bathroomsMax: doublePrecision("bathrooms_max"),
    propertyTypes: text("property_types")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    moveInDate: date("move_in_date", { mode: "string" }),
    /** Mandatory criteria — never silently relaxed. */
    requiredAmenities: text("required_amenities")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** Nice-to-have preferences used for ranking (Phase 4). */
    preferredAmenities: text("preferred_amenities")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** Mandatory avoid-list, stored as { code, label, kind } objects. */
    dealbreakers: jsonb("dealbreakers")
      .$type<Dealbreaker[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    /** Reserved for semantic matching in later phases (pgvector). */
    descriptionEmbedding: vector("description_embedding"),
    status: profileStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  },
  (table) => [index("search_profiles_user_id_idx").on(table.userId)],
);

export const searchProfileAreas = pgTable(
  "search_profile_areas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => searchProfiles.id, { onDelete: "cascade" }),
    position: smallint("position").notNull().default(0),
    kind: areaKindEnum("kind").notNull(),
    label: text("label").notNull(),
    provinceCode: text("province_code"),
    municipality: text("municipality"),
    city: text("city"),
    suburb: text("suburb"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    radiusKm: doublePrecision("radius_km"),
    /** Derived PostGIS point, written with ST_SetSRID(ST_MakePoint(lng, lat), 4326). */
    location: geographyPoint("location"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  },
  (table) => [index("search_profile_areas_profile_id_idx").on(table.profileId)],
);

/** One run of the listing collector against a single source adapter. */
export const sourceSyncRuns = pgTable(
  "source_sync_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: text("source").notNull(),
    trigger: text("trigger").notNull().default("manual"),
    status: text("status").notNull().default("running"),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true, mode: "string" }),
    durationMs: integer("duration_ms"),
    pagesFetched: integer("pages_fetched").notNull().default(0),
    listingsFetched: integer("listings_fetched").notNull().default(0),
    listingsNew: integer("listings_new").notNull().default(0),
    listingsUpdated: integer("listings_updated").notNull().default(0),
    listingsUnchanged: integer("listings_unchanged").notNull().default(0),
    listingsRemoved: integer("listings_removed").notNull().default(0),
    errorMessage: text("error_message"),
    coverage: jsonb("coverage").$type<Record<string, unknown> | null>(),
  },
  (table) => [index("source_sync_runs_source_started_idx").on(table.source, table.startedAt)],
);

/**
 * Normalised source listings collected from every adapter. One row per source
 * advertisement; canonical property identity / deduplication arrives in Phase 3.
 * first_seen_at / last_seen_at / last_checked_at are collector-managed and
 * independent of advertised_at / source_updated_at.
 */
export const listings = pgTable(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: text("source").notNull(),
    sourceListingId: text("source_listing_id").notNull(),
    sourceUrl: text("source_url").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    propertyType: text("property_type").notNull(),
    priceCents: integer("price_cents").notNull(),
    depositCents: integer("deposit_cents"),
    adminFeeCents: integer("admin_fee_cents"),
    otherRecurringFeesCents: integer("other_recurring_fees_cents"),
    bedrooms: smallint("bedrooms"),
    bathrooms: doublePrecision("bathrooms"),
    sizeSqm: doublePrecision("size_sqm"),
    parkingSpaces: smallint("parking_spaces"),
    furnishing: text("furnishing"),
    availableFrom: date("available_from", { mode: "string" }),
    provinceCode: text("province_code"),
    province: text("province"),
    municipality: text("municipality"),
    city: text("city"),
    suburb: text("suburb"),
    streetAddress: text("street_address"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    location: geographyPoint("location"),
    locationResolution: text("location_resolution").notNull().default("unresolved"),
    locationNotes: jsonb("location_notes")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    amenities: text("amenities")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    images: jsonb("images")
      .$type<{ url: string; alt: string | null }[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    agent: jsonb("agent")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    videoUrl: text("video_url"),
    provenance: jsonb("provenance")
      .$type<unknown[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    raw: jsonb("raw"),
    contentHash: text("content_hash").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    advertisedAt: timestamp("advertised_at", { withTimezone: true, mode: "string" }),
    sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true, mode: "string" }),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    removedAt: timestamp("removed_at", { withTimezone: true, mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("listings_source_listing_unique").on(table.source, table.sourceListingId),
    index("listings_source_idx").on(table.source),
    index("listings_province_city_idx").on(table.provinceCode, table.city),
    index("listings_price_idx").on(table.priceCents),
    index("listings_is_active_idx").on(table.isActive),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type SearchProfileRow = typeof searchProfiles.$inferSelect;
export type SearchProfileAreaRow = typeof searchProfileAreas.$inferSelect;
export type SourceSyncRunRow = typeof sourceSyncRuns.$inferSelect;
export type ListingRow = typeof listings.$inferSelect;
