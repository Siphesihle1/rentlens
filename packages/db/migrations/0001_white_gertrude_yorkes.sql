CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"source_listing_id" text NOT NULL,
	"source_url" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"property_type" text NOT NULL,
	"price_cents" integer NOT NULL,
	"deposit_cents" integer,
	"admin_fee_cents" integer,
	"other_recurring_fees_cents" integer,
	"bedrooms" smallint,
	"bathrooms" double precision,
	"size_sqm" double precision,
	"parking_spaces" smallint,
	"furnishing" text,
	"available_from" date,
	"province_code" text,
	"province" text,
	"municipality" text,
	"city" text,
	"suburb" text,
	"street_address" text,
	"latitude" double precision,
	"longitude" double precision,
	"location" geography(Point,4326),
	"location_resolution" text DEFAULT 'unresolved' NOT NULL,
	"location_notes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"amenities" text[] DEFAULT '{}'::text[] NOT NULL,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"agent" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"video_url" text,
	"provenance" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"raw" jsonb,
	"content_hash" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"advertised_at" timestamp with time zone,
	"source_updated_at" timestamp with time zone,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"removed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_sync_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"trigger" text DEFAULT 'manual' NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"duration_ms" integer,
	"pages_fetched" integer DEFAULT 0 NOT NULL,
	"listings_fetched" integer DEFAULT 0 NOT NULL,
	"listings_new" integer DEFAULT 0 NOT NULL,
	"listings_updated" integer DEFAULT 0 NOT NULL,
	"listings_unchanged" integer DEFAULT 0 NOT NULL,
	"listings_removed" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"coverage" jsonb
);
--> statement-breakpoint
CREATE UNIQUE INDEX "listings_source_listing_unique" ON "listings" USING btree ("source","source_listing_id");--> statement-breakpoint
CREATE INDEX "listings_source_idx" ON "listings" USING btree ("source");--> statement-breakpoint
CREATE INDEX "listings_province_city_idx" ON "listings" USING btree ("province_code","city");--> statement-breakpoint
CREATE INDEX "listings_price_idx" ON "listings" USING btree ("price_cents");--> statement-breakpoint
CREATE INDEX "listings_is_active_idx" ON "listings" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "source_sync_runs_source_started_idx" ON "source_sync_runs" USING btree ("source","started_at");--> statement-breakpoint
CREATE INDEX "listings_location_idx" ON "listings" USING gist ("location");