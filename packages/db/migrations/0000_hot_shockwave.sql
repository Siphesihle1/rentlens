CREATE EXTENSION IF NOT EXISTS postgis;--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TYPE "public"."area_kind" AS ENUM('province', 'municipality', 'city', 'town', 'suburb', 'map_area');--> statement-breakpoint
CREATE TYPE "public"."profile_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TABLE "search_profile_areas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"kind" "area_kind" NOT NULL,
	"label" text NOT NULL,
	"province_code" text,
	"municipality" text,
	"city" text,
	"suburb" text,
	"latitude" double precision,
	"longitude" double precision,
	"radius_km" double precision,
	"location" geography(Point,4326),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "search_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"budget_max_cents" integer NOT NULL,
	"bedrooms_min" smallint DEFAULT 0 NOT NULL,
	"bedrooms_max" smallint,
	"bathrooms_min" double precision DEFAULT 0 NOT NULL,
	"bathrooms_max" double precision,
	"property_types" text[] DEFAULT '{}'::text[] NOT NULL,
	"move_in_date" date,
	"required_amenities" text[] DEFAULT '{}'::text[] NOT NULL,
	"preferred_amenities" text[] DEFAULT '{}'::text[] NOT NULL,
	"dealbreakers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"description_embedding" vector,
	"status" "profile_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "search_profile_areas" ADD CONSTRAINT "search_profile_areas_profile_id_search_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."search_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "search_profiles" ADD CONSTRAINT "search_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "search_profile_areas_profile_id_idx" ON "search_profile_areas" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "search_profiles_user_id_idx" ON "search_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_hash_unique" ON "sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_unique" ON "users" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "search_profile_areas_location_idx" ON "search_profile_areas" USING gist ("location");