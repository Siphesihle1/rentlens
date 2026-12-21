# RentLens

**Rent with your eyes wide open.** RentLens is a tenant-side rental intelligence and coordination platform for South Africa. It turns a tenant's rental brief into a structured, persistent search profile — clearly separating **mandatory criteria** from **preferences** — and lays the foundation for cross-platform discovery, due diligence, availability checks, agent enquiries and viewing coordination.

This repository currently implements **Phase 1 — Application foundation and search preferences** and **Phase 2 — Cross-platform listing ingestion** from the implementation plan, including two realistic mock platforms (a rentals-only Rental Property-style listing website and a TikTok-style vertical video app) with their own APIs, adapters and a listing collector.

---

## Phase 1 at a glance

| Phase 1 requirement                                   | How it is implemented                                                                                                                                                                                                                   |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend (React, TypeScript, Next.js)                 | `apps/web` — Next.js 16 App Router, React 19, Tailwind CSS v4, Leaflet map picker                                                                                                                                                       |
| Backend (TypeScript, Effect, HTTP API)                | `apps/api` — Effect 3 services/repositories behind a **GraphQL** API (GraphQL Yoga + `graphql-js`) served through Effect’s HTTP router; single `/graphql` endpoint with GraphiQL                                                        |
| Database + migrations (PostgreSQL, PostGIS, pgvector) | `packages/db` — PostgreSQL 17, Drizzle schema + SQL migrations, PostGIS `geography(Point,4326)` search areas, pgvector `vector` embedding column                                                                                        |
| Authentication                                        | Email + password (scrypt), opaque session tokens stored as peppered SHA-256 hashes, HttpOnly cookie set by Next.js auth route handlers                                                                                                  |
| Shared validation schemas                             | `packages/shared` — Zod schemas, catalogues and the South African location dataset used by both web and API                                                                                                                             |
| Search profile fields                                 | Multiple areas (province, municipality, city, town, suburb or map radius), max monthly budget in ZAR, bedrooms, bathrooms, property types, move-in date, required amenities, preferred amenities, dealbreakers                          |
| Natural-language → structured profile                 | The `parseSearchDescription` GraphQL mutation calls Fireworks AI (OpenAI-compatible) with a strict JSON schema, then re-validates and normalises every field server-side. The user reviews, edits and confirms before anything is saved |
| Mandatory vs preferences                              | Stored separately; an amenity can never be both; required wins if the model puts it in both; the UI labels mandatory criteria as **Never relaxed**; the API rejects overlap                                                             |
| Dashboard navigation                                  | Overview, Search results, Shortlist, Enquiries, Viewings, plus profile list/editor and a mobile drawer                                                                                                                                  |
| Acceptance criterion                                  | ✅ A user can create, edit and persist a search profile through either natural language or conventional form controls                                                                                                                   |

**Search results** is live: it shows the unified listing set collected from both mock platforms, matched on the selected profile's areas and maximum budget, with source badges, coverage gaps and a refresh button. **Shortlist**, **Enquiries** and **Viewings** remain honest phase-labelled empty states.

---

## Phase 2 at a glance

| Phase 2 requirement                                    | How it is implemented                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ListingSource` interface                              | `packages/listing-sources` — unified `ListingSource` interface (`search`, `getListing`, `fetchCoverage`, `healthCheck`) plus canonical `NormalizedListing`, `SourceCoverage` and typed `ListingSourceError`                                                                                                                                                                                                             |
| Mock property listing platform                         | `apps/mock-property-portal` (:4100) — Rental Property (mock), a rentals-only listing website with 19 rental listings across all 9 provinces, real apartment photos, listing detail pages, search/filters and a JSON API (`/api/listings`, `/api/listings/:id`, `/api/coverage`, `/api/health`)                                                                                                                          |
| Mock video content platform                            | `apps/mock-video` (:4200) — RentTok, a TikTok-style vertical video feed with 14 real-footage apartment-tour videos (8 showcase apartments that are also on the rental portal; 6 are video-only), small red-with-white-outline price/features overlays baked into each MP4, a desktop comments panel, likes/comments/save interactions and a JSON API (`/api/videos`, `/api/videos/:id`, `/api/coverage`, `/api/health`) |
| Adapter per platform                                   | `PropertyPortalAdapter` and `VideoContentAdapter` in `packages/listing-sources/src/adapters/` — both implement `ListingSource`; the collector knows nothing about the underlying APIs                                                                                                                                                                                                                                   |
| Nationwide discovery + geographic filters + pagination | Adapters forward province/municipality/city/suburb/radius/budget/bedroom/property-type filters and page/pageSize/updatedSince to the mock APIs; collector paginates nationwide until `hasMore` is false                                                                                                                                                                                                                 |
| Incremental refresh                                    | Scheduled runs pass `updatedSince` (last successful run time) to adapters; full runs detect removed listings and deactivate them; content hashes detect new vs updated vs unchanged                                                                                                                                                                                                                                     |
| Normalise SA locations                                 | Shared dataset resolution (`resolveNormalizedLocation`, `resolveVideoLocation`) fills province/municipality/city/suburb and coordinates, disambiguates place names (e.g. Rosebank GP vs WC) and notes approximate/unresolved locations; missing street addresses stay `null`                                                                                                                                            |
| Normalise listing fields                               | Price (stored as integer cents), deposit, admin fee, property type, bedrooms, bathrooms, size, parking, furnishing, move-in date, amenities (canonical codes), images, agent, source URL, advertised/updated timestamps, `videoUrl` for video sources                                                                                                                                                                   |
| Provenance                                             | Every normalised field carries `{ field, sourceField, sourceUrl, sourceValue, note? }`; video fields point to the overlay line or caption they came from; missing fees are explicit `null` with a note, never zero                                                                                                                                                                                                      |
| First-seen / last-seen / last-checked                  | Collector-managed columns on `listings`, independent of `advertised_at` and `source_updated_at`; shown on listing cards                                                                                                                                                                                                                                                                                                 |
| Rate limiting, caching, retries, error logging         | `SourceHttpClient` in `packages/listing-sources/src/http.ts`: per-source throttle, in-memory TTL cache, exponential-backoff retries on network/429/5xx, structured error logging; failed runs recorded in `source_sync_runs`                                                                                                                                                                                            |
| Scheduled refresh + newly discovered/changed listings  | API scheduler runs a full collection ~2s after startup (configurable) and an incremental refresh every 15 minutes; manual refresh via the `refreshListings` GraphQL mutation / **Refresh listings** button; new/updated/removed counts per run                                                                                                                                                                          |
| Two sources in one result set; failure isolation       | `listings(profileId)` returns one normalised, paginated result set across both adapters with `sourcesIncluded`; each source runs independently — a failed source is recorded as `failed` with its error while the other sources still succeed (overall status `partial`) and existing listings are retained                                                                                                             |
| **Acceptance criteria**                                | ✅ Listings from the property portal and video app are imported into one consistent search result set (the same Midrand apartment appears from both sources ahead of Phase 3 deduplication), and individual source failures do not break the entire search                                                                                                                                                              |

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[Next.js web app<br/>React 19 · Tailwind v4]
    end
    subgraph Next["apps/web (same origin :3000)"]
        BFF["/api/auth/login · register · logout<br/>HttpOnly session cookie"]
        RW["/api/* rewrite"]
    end
    subgraph API["apps/api (:4000, Effect + GraphQL Yoga)"]
        GQL["/graphql · GraphiQL<br/>Yoga + resolvers"]
        SVC["Effect services & repositories<br/>auth · profiles · NL parser"]
        COLL["Listing collector<br/>scheduler · upsert · sync runs"]
        GQL --> SVC
        GQL --> COLL
    end
    subgraph Sources["packages/listing-sources"]
        LSI["ListingSource interface<br/>NormalizedListing · provenance"]
        PPA["PropertyPortalAdapter"]
        VCA["VideoContentAdapter"]
        PPA -.implements.-> LSI
        VCA -.implements.-> LSI
    end
    subgraph Mock["Mock platforms (own APIs)"]
        PP["Rental Property (mock)<br/>:4100 · 19 listings · all 9 provinces"]
        RT["RentTok (mock)<br/>:4200 · 14 vertical tour videos"]
    end
    LLM[Fireworks AI<br/>JSON-schema structured output]
    DB[(PostgreSQL 17<br/>PostGIS · pgvector)]

    UI --> BFF
    UI --> RW
    BFF --> GQL
    RW --> GQL
    SVC --> LLM
    SVC --> DB
    COLL --> PPA
    COLL --> VCA
    PPA --> PP
    VCA --> RT
    COLL --> DB
```

**Request flow**

- The API is a single **GraphQL** endpoint at `http://localhost:4000/graphql` (POST for operations, GET in a browser for GraphiQL).
- The browser only talks to the Next.js origin (`http://localhost:3000`). `/api/*` is rewritten to the Effect API on `:4000`, so the browser posts GraphQL operations to `/api/graphql`. The exceptions are `/api/auth/login|register|logout`, which are Next.js BFF route handlers that execute the GraphQL `login`/`register`/`logout` mutations upstream and set/clear the `rentlens_session` HttpOnly cookie. This keeps cookies first-party in development with no CORS setup and never exposes the session token to browser JavaScript.
- API clients can authenticate with `Authorization: Bearer <token>` (the `token` returned by the `login` and `register` mutations) or with the session cookie.
- All profile queries are scoped by `user_id`; another user's profile resolves to a `NOT_FOUND` GraphQL error.
- **Phase 2 ingestion:** the API's listing collector (scheduled + on-demand) calls each adapter, which calls its mock platform's JSON API. The collector normalises/upserts listings into PostgreSQL and records a `source_sync_runs` row per source. The browser never talks to the mock platforms directly — it reads the unified result set from RentLens GraphQL and links out to the original source URLs.

### Repository layout

```
rentlens/
├─ apps/
│  ├─ api/                    Effect GraphQL API
│  │  └─ src/
│  │     ├─ auth/             scrypt password hashing, session tokens, token resolution
│  │     ├─ graphql/          resolvers, error mapping, context, Yoga/Effect server + scheduler
│  │     │  └─ schema/        SDL by service: auth.graphql, health.graphql, search-profiles.graphql, listings.graphql, root.graphql
│  │     ├─ ingestion/        listing collector (pagination, upsert, change detection, per-source isolation)
│  │     ├─ llm/              Fireworks client, JSON schema, prompt, draft normaliser
│  │     ├─ repositories/     Drizzle queries for users/sessions/profiles/listings/sync runs
│  │     ├─ config.ts db.ts errors.ts main.ts seed.ts
│  ├─ web/                    RentLens Next.js frontend (:3000)
│  │  ├─ src/app/             landing, login, register, dashboard pages, auth BFF routes
│  │  ├─ src/components/      dashboard shell, profile form, areas/map picker, criteria summary, listing cards, source panel
│  │  ├─ src/lib/             API client (typed GraphQL operations), auth context, toast, hooks
│  │  └─ e2e/                 Playwright tests + deterministic parse fixtures
│  ├─ mock-property-portal/   Rental Property (mock) — rentals-only listing website (:4100)
│  │  ├─ src/app/             home, search, listing detail, JSON API routes
│  │  └─ public/listings/     real apartment photos (3 JPGs per listing)
│  └─ mock-video/             RentTok — TikTok-style mock vertical video app (:4200)
│     ├─ src/app/             video feed, /video/[id] redirect, JSON API routes
│     ├─ scripts/             Pexels media manifest + overlay renderer + ffmpeg video builder (media:build)
│     └─ public/              MP4 tour videos (real footage + baked-in overlay) + JPG posters
├─ packages/
│  ├─ shared/                 Zod schemas, catalogues, SA location dataset, formatters
│  │  ├─ scripts/             location dataset generator + source data
│  │  └─ src/data/            generated sa-locations.ts (9 provinces, 232 municipalities, 1 071 towns, 1 285 suburbs)
│  ├─ mock-data/              shared mock inventory (19 portal listings, 14 video posts) + query helpers
│  ├─ listing-sources/        ListingSource interface, HTTP client (rate limit/cache/retry), normalisers, adapters, tests
│  └─ db/                     Drizzle schema, SQL migrations, migration runner
├─ docker/postgres/           PostgreSQL 17 + PostGIS + pgvector image
├─ docker-compose.yml
├─ .env.example
└─ package.json               pnpm workspace scripts
```

### Technology choices

- **Effect 3.22 + GraphQL Yoga 6 + `graphql-js` 16** — a single GraphQL schema (SDL + resolvers in `apps/api/src/graphql/schema.ts`) served at `/graphql` by Yoga through Effect’s `HttpRouter`/`HttpServer`. Resolvers execute Effect programs on a shared `ManagedRuntime`; tagged domain errors (`ApiValidationError`, `UnauthorizedError`, `NotFoundError`, …) map to GraphQL error codes (`BAD_USER_INPUT`, `UNAUTHENTICATED`, `NOT_FOUND`, …) with field-level details. GraphiQL is served on GET `/graphql`.
- **Drizzle ORM + `pg`** — typed schema, generated SQL migrations, transactional writes for profiles + areas.
- **PostgreSQL 17 + PostGIS + pgvector** — `search_profile_areas.location` is a `geography(Point,4326)` written with `ST_SetSRID(ST_MakePoint(lng, lat), 4326)` (GiST-indexed) ready for radius queries in Phase 4; `search_profiles.description_embedding` is a dimension-less `vector` column ready for embeddings.
- **Zod 4 in `@rentlens/shared`** — the canonical validation contract. The Effect API uses Effect Schema for transport shape, then validates with the same Zod schemas so the browser and server enforce identical rules and return the same field-level errors.
- **Fireworks AI (OpenAI-compatible)** — model configurable via `FIREWORKS_MODEL` (default `accounts/fireworks/models/deepseek-v4p1-flash`), using `response_format: { type: "json_schema" }`.
- **Tailwind CSS v4 + self-hosted Fontsource fonts** — Fraunces (display) and Manrope (body); no external font requests at build time.
- **Mock platforms as separate Next.js apps** — each has its own UI and JSON API and shares only `@rentlens/mock-data`. Media uses real apartment stock photos and videos from Pexels (free Pexels License; sources listed in `apps/mock-video/scripts/media-manifest.mjs`). `pnpm media:build` downloads the originals once into a local cache, crops/resizes listing photos with `sharp`, and composes each vertical tour video from real footage with `ffmpeg-static` (H.264 MP4, 1080×1920, 8s, baked-in red-with-white-outline text overlay). No API keys are required, and the processed assets are committed so the apps run without regenerating media.
- **Adapters as a standalone package (`@rentlens/listing-sources`)** — pure TypeScript, no dependency on Effect or the database, so they can be reused by workers or tests. `SourceHttpClient` centralises rate limiting (per-source throttle), response caching, retry/backoff and error logging.

---

## Quick start

### Prerequisites

- Node.js **22+** (tested on 24) and **pnpm 12** (`corepack enable` or install pnpm)
- Docker with Compose v2 (PostgreSQL runs in a container)
- A **Fireworks AI API key** for natural-language parsing (the form works without one)

### 1. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set `FIREWORKS_API_KEY`. Everything else has working local defaults.

> `.env` is git-ignored. Never commit real keys.

### 2. Install dependencies

```bash
pnpm install
```

### 3. Start PostgreSQL (PostGIS + pgvector)

```bash
pnpm db:up
```

This builds `docker/postgres/Dockerfile` (`pgvector/pgvector:pg17` + `postgresql-17-postgis-3`) and starts `rentlens-db` on `localhost:5432`.

> On Windows with Docker running inside WSL, run Compose from WSL against the repo path, e.g.
> `wsl -d Ubuntu -- bash -lc 'cd /mnt/c/msys64/home/<you>/Projects/rentlens && docker compose up -d --build db'`.

### 4. Run migrations (and optionally seed the demo account)

```bash
pnpm db:migrate
pnpm db:seed        # optional: demo@rentlens.co.za / RentLens2026 with a sample Midrand profile
```

### 5. Start all four apps

```bash
pnpm dev
```

| App                    | URL                             | Notes                                                             |
| ---------------------- | ------------------------------- | ----------------------------------------------------------------- |
| RentLens web app       | <http://localhost:3000>         | **Explore with the demo account** signs in with the seeded tenant |
| RentLens GraphQL API   | <http://localhost:4000/graphql> | Open in a browser for GraphiQL                                    |
| Rental Property (mock) | <http://localhost:4100>         | Rentals-only listing website · API at `/api/listings`             |
| RentTok (mock)         | <http://localhost:4200>         | Vertical video feed · API at `/api/videos`                        |

`pnpm dev` builds the shared packages first, then runs all four apps in parallel. About 2 seconds after the API starts, the listing collector runs a full ingestion from both mock platforms (configurable via `INGESTION_REFRESH_ON_START`); you can also trigger it from the **Refresh listings** button on **Search results** or the `refreshListings` GraphQL mutation. If a mock platform isn't running, that source's run is recorded as failed and the other sources still succeed.

Run individual apps with `pnpm dev:api`, `pnpm dev:web`, `pnpm dev:portal` or `pnpm dev:video`.

---

## Environment variables

| Variable                     | Default                                                | Purpose                                                                                            |
| ---------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`               | `postgres://rentlens:rentlens@localhost:5432/rentlens` | PostgreSQL connection string                                                                       |
| `API_PORT`                   | `4000`                                                 | Effect API port                                                                                    |
| `WEB_ORIGIN`                 | `http://localhost:3000`                                | Allowed CORS origin for direct API access                                                          |
| `SESSION_SECRET`             | dev fallback                                           | Pepper for hashed session tokens — set a long random value in production                           |
| `FIREWORKS_API_KEY`          | —                                                      | Fireworks API key; when absent the parse endpoint returns a clear `503` and the UI offers the form |
| `FIREWORKS_BASE_URL`         | `https://api.fireworks.ai/inference/v1`                | OpenAI-compatible base URL                                                                         |
| `FIREWORKS_MODEL`            | `accounts/fireworks/models/deepseek-v4p1-flash`        | Model used for structured parsing                                                                  |
| `API_URL`                    | `http://localhost:4000`                                | Used by Next.js rewrites and auth route handlers (read by the web app)                             |
| `NODE_ENV`                   | `development`                                          | When `production`, the web layer marks the session cookie `Secure`                                 |
| `LISTING_PORTAL_URL`         | `http://localhost:4100`                                | Base URL of the mock property portal consumed by `PropertyPortalAdapter`                           |
| `VIDEO_APP_URL`              | `http://localhost:4200`                                | Base URL of the mock video app consumed by `VideoContentAdapter`                                   |
| `INGESTION_REFRESH_ON_START` | `true`                                                 | Run a full collection ~2s after API startup (set `false` to disable)                               |
| `INGESTION_INTERVAL_MINUTES` | `15`                                                   | Incremental scheduled refresh interval; `0` disables the schedule                                  |
| `INGESTION_PAGE_SIZE`        | `20`                                                   | Page size requested from each adapter                                                              |
| `INGESTION_MAX_PAGES`        | `50`                                                   | Safety cap on pages per source per run                                                             |
| `INGESTION_RATE_LIMIT_MS`    | `150`                                                  | Minimum delay between outbound requests per source adapter                                         |
| `INGESTION_CACHE_TTL_MS`     | `15000`                                                | In-memory response cache TTL per adapter                                                           |

The API dev/start scripts set `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=3000` because some networks take longer than Node's default 250 ms happy-eyeballs timeout to reach Fireworks' edge. The LLM client also uses a dedicated `undici` agent with a 4 s connect-attempt timeout.

---

## Scripts

| Command                                                 | What it does                                                                                                                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`                                              | Builds shared packages, then runs API + web + mock portal + mock video app in parallel                                                                             |
| `pnpm dev:api` / `dev:web` / `dev:portal` / `dev:video` | Run one app at a time                                                                                                                                              |
| `pnpm media:build`                                      | Rebuilds listing photos and tour videos from the Pexels source manifest (downloads into a cache, then sharp + ffmpeg-static; ~60s)                                 |
| `pnpm build`                                            | Builds shared → mock-data → listing-sources → db → api → mock portal → mock video → web                                                                            |
| `pnpm typegn`                                           | Generates TypeScript schema + resolver types from the `.graphql` SDL files into `apps/api/src/graphql/generated/types.ts` (run after editing any SDL file)         |
| `pnpm typecheck`                                        | Builds shared, then typechecks every package                                                                                                                       |
| `pnpm lint` / `pnpm lint:fix`                           | ESLint across the monorepo (flat config: TypeScript rules + Next.js/React rules for `apps/web` + `prettier/prettier` formatting warnings; `lint:fix` also formats) |
| `pnpm format` / `pnpm format:check`                     | Prettier write / check across the whole workspace (root `.prettierrc`, ignores in `.prettierignore`; `.vscode/settings.json` enables format-on-save)               |
| `pnpm test`                                             | Unit tests (`@rentlens/shared`, `@rentlens/mock-data`, `@rentlens/listing-sources`, `@rentlens/api`)                                                               |
| `pnpm db:up` / `pnpm db:down`                           | Start / stop the PostgreSQL container                                                                                                                              |
| `pnpm db:generate`                                      | Regenerate Drizzle migration from `packages/db/src/schema.ts` (see note below)                                                                                     |
| `pnpm db:migrate`                                       | Apply migrations                                                                                                                                                   |
| `pnpm db:seed`                                          | Create the demo tenant + sample profile if missing                                                                                                                 |
| `pnpm e2e`                                              | Playwright E2E suite (expects the API and both mock platforms to be running; starts/reuses Next.js)                                                                |
| `pnpm flow:video`                                       | Records the live flow (type brief → AI interpretation → save → search results → refresh) to `docs/recordings/phase-2-flow.mp4`                                     |

> **Migration note:** Drizzle quotes custom column types, so `geography(Point,4326)` must be unquoted manually in the generated SQL (see `packages/db/migrations/0000_hot_shockwave.sql`). The migration also prepends `CREATE EXTENSION IF NOT EXISTS postgis;` and `CREATE EXTENSION IF NOT EXISTS vector;` and adds a GiST index on `location`.

> **VS Code formatting & linting:** install the recommended extensions when prompted (`.vscode/extensions.json` recommends **Prettier - Code formatter** and **ESLint**). Workspace settings make Prettier the default formatter with format-on-save for JS/TS/TSX, JSON, CSS, Markdown, YAML, GraphQL and HTML, and run ESLint fixes on save. Prettier auto-discovers the root `.prettierrc` from any subfolder, and `.prettierignore` excludes generated/build files.
>
> Prettier is also wired into ESLint via `eslint-plugin-prettier` + `eslint-config-prettier`: formatting differences in JS/TS/TSX files are reported as `prettier/prettier` **warnings** in the editor’s Problems panel and in `pnpm lint` output (auto-fixable with `pnpm lint:fix` or the ESLint quick-fix). `pnpm format:check` remains the strict formatting gate. If nothing shows up, check the **ESLint** and **Prettier** output panels and confirm both extensions are installed and enabled for the workspace.

---

## What you can do in the app

### Natural language → structured profile

1. From the dashboard choose **Describe it in your own words** (or **New search profile**).
2. Type a brief — or pick one of the example briefs — and press **Interpret with AI**.
3. The API sends the brief to Fireworks with a strict JSON schema covering every profile field plus `assumptions`, `questions` and `missingRequiredFields`.
4. The response is re-validated and normalised server-side:
   - locations are resolved against the canonical South African dataset (with aliases such as Port Elizabeth → Gqeberha, JHB → Johannesburg); canonical coordinates are preferred over the model's estimates;
   - unknown amenity/property-type codes are dropped;
   - an amenity that appears as both required and preferred is kept as **mandatory** and an assumption explains why;
   - unknown dealbreakers become `custom:<slug>` entries;
   - reversed ranges are repaired with a note; past move-in dates are cleared;
   - missing required fields (`areas`, `budgetMaxZar`) are reported instead of invented.
5. The review screen shows the AI summary, assumptions to check and questions to confirm, followed by the fully editable profile form. **Nothing is persisted until you press Confirm & save profile.**

If the model is unavailable or returns something unusable, the error is shown in plain language and the user can switch to the form (their description is kept as the original brief).

### Form controls

- **Areas** — quick search across 9 provinces / 232 municipalities / 1 071 towns / 1 285 suburbs with aliases, a cascading Province → Municipality → City/Town → Suburb picker, and a **Map radius** tab (OpenStreetMap tiles via Leaflet, click or jump to a place, 1–50 km radius, auto-labelled by the nearest known place).
- **Budget** — formatted ZAR input with quick-set presets; rent ceiling only for Phase 1.
- **Bedrooms / bathrooms** — min pills + optional max selects, validated so max ≥ min.
- **Property types** — multi-select chips; none selected means any type.
- **Move-in date** — date picker with an “I'm flexible” clear action; the AI resolves relative dates against today's date (Africa/Johannesburg).
- **Mandatory criteria** — must-have amenities from a grouped catalogue plus dealbreakers (issues to avoid, property features to avoid, rules that rule it out) and custom dealbreakers. Labelled **Never relaxed**.
- **Preferences** — nice-to-haves used for ranking only. Amenities already marked mandatory are locked in the preferences picker; marking a preference as mandatory moves it out of preferences.
- **Validation** — inline field/section errors, an error summary, scroll-to-first-error, and server-side validation with field-level messages. The same rules run in the browser and the API.

### Dashboard

- **Overview** — greeting, stats, saved profile cards (areas, budget, size, move-in, mandatory/preference counts), and the rental pipeline preview.
- **Search results** — pick a profile to see its criteria summary, the live **Sources & coverage** panel (active counts, last run stats, coverage gaps, refresh button) and the collected listings from both mock platforms. Each listing card shows price, location (with approximate-location badge when relevant), beds/baths/size/parking, amenities, source badge, agent/creator, first-seen and last-checked times and source links. Pagination, empty states and source-failure warnings are included.
- **Shortlist / Enquiries / Viewings** — phase-labelled empty states describing the planned workflow.
- **Profiles** — create, edit, delete (with confirmation); sidebar lists all profiles with budget; changes persist in PostgreSQL and survive reloads.
- Fully responsive with a mobile drawer; no horizontal overflow at 390 px.

---

## GraphQL API

- **Endpoint:** `http://localhost:4000/graphql` — POST `{ query, variables, operationName? }`
- **IDE:** open `http://localhost:4000/graphql` in a browser for **GraphiQL** (schema browser, docs, autocomplete)
- **Browser path:** `/api/graphql` on the Next.js origin (same-origin proxy to the API)
- **Auth:** `Authorization: Bearer <token>` header, or the `rentlens_session` cookie (set by the Next.js BFF auth routes)
- **Errors:** GraphQL returns HTTP 200 with an `errors` array; each error carries `extensions.code` and, for validation failures, `extensions.fields`

| `extensions.code`       | Meaning                                                                        |
| ----------------------- | ------------------------------------------------------------------------------ |
| `BAD_USER_INPUT`        | Shared Zod validation failed; `extensions.fields` maps field paths to messages |
| `UNAUTHENTICATED`       | Missing, invalid or expired session                                            |
| `NOT_FOUND`             | Profile doesn’t exist or belongs to another user                               |
| `CONFLICT`              | Email already registered                                                       |
| `SERVICE_UNAVAILABLE`   | LLM not configured, or the AI provider is unavailable                          |
| `INTERNAL_SERVER_ERROR` | Unexpected server error (details are logged server-side, not leaked)           |

### Operations

| Type     | Field                                                                      | Auth | Purpose                                                          |
| -------- | -------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------- |
| Query    | `health: Health!`                                                          | —    | API / DB / LLM status                                            |
| Query    | `me: User!`                                                                | ✅   | Current user                                                     |
| Query    | `searchProfiles: [SearchProfile!]!`                                        | ✅   | List the current user’s profiles                                 |
| Query    | `searchProfile(id: ID!): SearchProfile`                                    | ✅   | Get one profile (`NOT_FOUND` otherwise)                          |
| Mutation | `register(input: RegisterInput!): AuthPayload!`                            | —    | Create account → `{ user, token, expiresAt }`                    |
| Mutation | `login(input: LoginInput!): AuthPayload!`                                  | —    | Sign in → `{ user, token, expiresAt }`                           |
| Mutation | `logout: LogoutResult!`                                                    | ✅   | Revoke the current session                                       |
| Mutation | `parseSearchDescription(description: String!): ParseDescriptionResult!`    | ✅   | Natural language → validated draft + AI meta (not persisted)     |
| Mutation | `createSearchProfile(input: SearchProfileInput!): SearchProfile!`          | ✅   | Create a profile (strict validation)                             |
| Mutation | `updateSearchProfile(id: ID!, input: SearchProfileInput!): SearchProfile!` | ✅   | Replace profile criteria                                         |
| Mutation | `deleteSearchProfile(id: ID!): DeleteProfileResult!`                       | ✅   | Delete a profile and its areas                                   |
| Query    | `listingSources: [ListingSourceStatus!]!`                                  | ✅   | Per-source active count, last run, coverage and gaps             |
| Query    | `listings(input: ListingsQueryInput): ListingPage!`                        | ✅   | Unified collected listings (optionally scoped to a profile)      |
| Query    | `listing(id: ID!): Listing`                                                | ✅   | One collected listing with full provenance                       |
| Query    | `sourceSyncRuns(source: String, limit: Int): [SourceSyncRun!]!`            | ✅   | Collector run history                                            |
| Mutation | `refreshListings(sources: [String!], mode: String): IngestionSummary!`     | ✅   | Run the collector (`full` or `incremental`, all or some sources) |

Key types: `SearchProfile` (areas, `budgetMaxZar`, bedrooms/bathrooms, `propertyTypes`, `moveInDate`, `requiredAmenities`, `preferredAmenities`, `dealbreakers`, timestamps), `SearchProfileInput` (same fields as input), `SearchArea`/`SearchAreaInput` (`kind: AreaKind!`, `label`, optional `provinceCode`, `municipality`, `city`, `suburb`, `latitude`, `longitude`, `radiusKm`), `Dealbreaker` (`code`, `label`, `kind`), and `ProfileDraft` (draft fields plus `assumptions`, `questions`, `missingRequiredFields`).

Phase 2 types: `Listing` (normalised listing fields, `location`, `amenities`, `images`, `agent`, `videoUrl`, `provenance`, `firstSeenAt`, `lastSeenAt`, `lastCheckedAt`), `ListingPage` (`listings`, pagination, `sourcesIncluded`, `coverageNotes`), `ListingSourceStatus` (`activeListings`, `lastRun`, `lastSuccessfulRun`, `coverage`, `gaps`), `SourceSyncRun`, `SourceCoverageInfo`, and `IngestionSummary`. `ListingsQueryInput` accepts `profileId` (restricts to that profile's areas and maximum budget), explicit `provinceCode`/`city`/`suburb`/price/bedroom/property-type/query filters, `includeInactive`, `page` and `pageSize`.

The SDL is written in `.graphql` files split by service under `apps/api/src/graphql/schema/`:

| File                      | Owns                                                                                                                                                                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.graphql`            | `User`, `AuthPayload`, `LogoutResult`, `RegisterInput`, `LoginInput`, `me`, `register`, `login`, `logout`                                                                                                                                           |
| `health.graphql`          | `Health`, `health`                                                                                                                                                                                                                                  |
| `search-profiles.graphql` | `AreaKind`, `DealbreakerKind`, `SearchArea(+Input)`, `Dealbreaker(+Input)`, `SearchProfile(+Input)`, `ProfileDraft`, `ProfileQuestion`, `ParseMeta`, `ParseDescriptionResult`, `DeleteProfileResult`, and the profile queries/mutations             |
| `listings.graphql`        | `Listing`, `ListingLocation`, `ListingImage`, `ListingAgent`, `FieldProvenance`, `ListingPage`, `SourceCoverageInfo`, `SourceSyncRun`, `ListingSourceStatus`, `IngestionSummary`, `ListingsQueryInput`, and the listing collector queries/mutations |
| `root.graphql`            | Base `Query` / `Mutation` operation types that the service files extend                                                                                                                                                                             |

`load-type-defs.ts` reads and concatenates every `*.graphql` file at startup (root first), and `scripts/copy-sdl.mjs` copies them into `dist/graphql/schema/` during `pnpm build` so compiled output stays runnable. Resolvers and the runtime wiring remain in `apps/api/src/graphql/schema.ts`.

**Generated types:** after changing any `.graphql` file, run `pnpm typegn` (root script → GraphQL Code Generator, config in `apps/api/codegen.ts`). It regenerates `apps/api/src/graphql/generated/types.ts` with schema types and resolver signatures (`Resolvers<GraphQLContext>`, `QueryResolvers`, `MutationResolvers`, input/output types). The resolver maps in `schema.ts` are typed against these generated `Resolvers`, so SDL changes surface as type errors until the resolvers are updated. The generated file is committed; re-run the script whenever the SDL changes.

**GraphQL, not REST:** the implementation plan’s API note says to use GraphQL over HTTP instead of REST. Every API operation is a GraphQL query or mutation on `/graphql`. The only other HTTP routes are the Next.js BFF cookie handlers (`/api/auth/login|register|logout` on the web app, not the API) and a plain-text hint at `/` on the API.

### Example: register, parse a brief and create a profile with curl

```bash
# 1. Register and capture the session token
TOKEN=$(curl -s -X POST http://localhost:4000/graphql \
  -H 'Content-Type: application/json' \
  -d '{"query":"mutation($input: RegisterInput!){ register(input:$input){ user { id email } token expiresAt } }","variables":{"input":{"name":"Thandi","email":"thandi@example.co.za","password":"RentLens2026"}}}' \
  | jq -r '.data.register.token')

# 2. Ask the LLM to turn a brief into a draft (not persisted)
curl -s -X POST http://localhost:4000/graphql \
  -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"query":"mutation($description: String!){ parseSearchDescription(description:$description){ draft { name summary areas { kind label provinceCode city latitude longitude radiusKm } budgetMaxZar bedroomsMin bedroomsMax propertyTypes moveInDate requiredAmenities preferredAmenities dealbreakers { code label kind } assumptions questions { field question } missingRequiredFields } meta { model durationMs parsedAt } } }","variables":{"description":"Find me a two-bedroom apartment or townhouse within 10 km of Midrand, below R11,000 per month. It must have a balcony or private garden and good security."}}'

# 3. Save a confirmed profile
curl -s -X POST http://localhost:4000/graphql \
  -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"query":"mutation($input: SearchProfileInput!){ createSearchProfile(input:$input){ id name budgetMaxZar areas { label } requiredAmenities } }","variables":{"input":{"name":"Midrand 2-bed","areas":[{"kind":"map_area","label":"Within 10 km of Midrand","provinceCode":"GP","municipality":"City of Johannesburg","city":"Midrand","latitude":-25.9793,"longitude":28.0529,"radiusKm":10}],"budgetMaxZar":11000,"bedroomsMin":2,"bedroomsMax":2,"bathroomsMin":1,"propertyTypes":["apartment","townhouse"],"moveInDate":"2027-03-01","requiredAmenities":["balcony","secure_complex"],"preferredAmenities":["pool","fibre_ready"],"dealbreakers":[{"code":"concern:maintenance","label":"Maintenance complaints","kind":"concern"}]}}}'
```

### Example: trigger collection and query unified listings

```graphql
mutation {
  refreshListings(mode: "full") {
    status
    totalNew
    totalUpdated
    totalUnchanged
    runs {
      source
      status
      listingsFetched
      errorMessage
    }
  }
}
```

```graphql
query MidrandResults($profileId: ID!) {
  listings(input: { profileId: $profileId, page: 1, pageSize: 9 }) {
    total
    sourcesIncluded
    coverageNotes
    listings {
      id
      source
      sourceListingId
      sourceUrl
      title
      priceZar
      bedrooms
      bathrooms
      videoUrl
      location {
        suburb
        city
        provinceCode
        resolution
      }
      provenance {
        field
        sourceField
        sourceValue
        note
      }
      firstSeenAt
      lastCheckedAt
    }
  }
}
```

---

## Mock platforms (Phase 2)

Both platforms are standalone Next.js apps with their own UI and JSON API, sharing only the fixture data in `@rentlens/mock-data`. They are clearly labelled as mocks; all listings, agents, creators, contact details and engagement numbers are fictional.

### Rental Property (mock) — `apps/mock-property-portal` (:4100)

A rentals-only South African property portal: white header with navy `RentalProperty` logo, Rent / Property advice / Agencies navigation (no Buy option), navy hero with a rent search card, featured listing cards with real apartment photos and price/bed/bath/parking/size, browse-by-province grid and listing detail pages with gallery, features, property details, agent card and a mock enquiry form.

- **Inventory:** 19 rental listings across all nine provinces (metro, town and township listings) with fictional agencies. Four are featured on the home page. Eight listings are deliberately duplicated on the video app.
- **API:**
  - `GET /api/listings?page=&pageSize=&province=&municipality=&city=&suburb=&minPrice=&maxPrice=&bedroomsMin=&bedroomsMax=&propertyType=&updatedSince=&q=&lat=&lng=&radiusKm=`
  - `GET /api/listings/:id`
  - `GET /api/coverage` — regions, notes and gaps
  - `GET /api/health`
- **Media:** 57 real apartment photos (3 JPGs per listing — living area, bedroom, kitchen or exterior), processed to 1200×800 and written into `public/listings/` by `pnpm media:build`.

### RentTok (mock) — `apps/mock-video` (:4200)

TikTok-style dark vertical feed: top bar with `Following | For You`, a centred 9:16 scroll-snap feed with autoplaying muted videos, right rail (creator avatar, like, comment, save, share, spinning music disc), captions with highlighted hashtags, mobile bottom navigation, desktop sidebar, a persistent desktop comments panel (`Comments | Creator videos` with local posting), a mobile comments sheet, like/save toggles and `?v=<videoId>` deep links.

- **Inventory:** 14 tour videos, each 8s, 1080×1920 H.264 MP4 built from real apartment footage with a small baked-in overlay (red text with a white outline): bed/bath/size, location, rent (e.g. `R10 900 p/m`), features and availability.
  - **Also on the rental portal:** `RT-001` Midrand 2-bed (`PP-1001`), `RT-002` Rosebank 1-bed loft (`PP-1004`), `RT-003` Umhlanga 2-bed sea views (`PP-1010`), `RT-004` Claremont pet-friendly 2-bed (`PP-1007`), `RT-008` Sandton CBD 2-bed (`PP-1002`), `RT-009` Irene/Centurion 3-bed townhouse (`PP-1003`), `RT-010` Cape Town CBD 1-bed (`PP-1006`), `RT-011` Summerstrand/Gqeberha 2-bed (`PP-1013`).
  - **Video-only apartments (not on the portal):** `RT-005` Observatory studio, `RT-006` Hatfield 1-bed, `RT-007` Durban North 2-bed, `RT-012` Morningside 1-bed, `RT-013` Parkhurst 2-bed, `RT-014` Sea Point studio.
- **API:**
  - `GET /api/videos?page=&pageSize=&updatedSince=&hashtag=&q=` — each post includes `caption`, `hashtags`, `onScreenText` (the overlay lines), author, stats, `videoUrl`, `posterUrl`, timestamps and comments
  - `GET /api/videos/:id`
  - `GET /api/coverage` — regions, notes and gaps (video coverage is limited to GP, KZN, WC and EC; no structured fee/address data)
  - `GET /api/health`
- **Media pipeline:** `pnpm media:build` runs `apps/mock-video/scripts/generate-media.mjs`. Real photos and clips listed in `scripts/media-manifest.mjs` are downloaded once into a cache (`RENTLENS_MEDIA_CACHE` overrides the location); photos are cropped to 1200×800 JPGs with `sharp`; each video clip is trimmed/looped to 8s, cropped to 1080×1920, and combined with a transparent overlay PNG rendered from `scripts/overlay.mjs` (red fill, white outline, ~46–88px text) via `ffmpeg-static`, then a JPG poster is extracted. The processed MP4s, posters and listing photos are committed.

### Adapters (`packages/listing-sources`)

- `ListingSource` — `search(query)`, optional `getListing(id)`, `fetchCoverage()`, `healthCheck()`; `search` takes pagination, geographic filters, price/bedroom/property-type filters, `updatedSince` and optional map radius, and returns `NormalizedListing[]` + pagination + coverage.
- `PropertyPortalAdapter` — calls `/api/listings` and maps every field, resolves the structured address against the SA dataset, normalises amenity labels to catalogue codes, builds provenance entries and absolute image/source URLs.
- `VideoContentAdapter` — calls `/api/videos` and **extracts** listings from untrusted overlay text and captions: price (`R10 900 p/m`), facts (`2 Bed · 1 Bath · 78 m²`), location line + hashtag province hints (`ROSEBANK, JOHANNESBURG` + `#gauteng`), feature chips, availability dates (`Available 1 March 2027` → `2027-03-01`), property type and furnishing. Videos without a price are skipped. Deposits/admin fees/street address are explicit `null` with provenance notes saying they are not published.
- **Shared normalisation:** `resolveNormalizedLocation` handles ambiguous names (Rosebank appears in GP and WC), missing street addresses (marked `approximate` with a note), unresolved places, and missing coordinates; `normalizeAmenityLabels` maps aliases (`Pool`, `Secure parking`, `Backup power`, `Garden`, `Uncapped Wi-Fi`) to canonical codes and preserves unknown features as `custom:<slug>`; `computeContentHash` drives change detection.
- **`SourceHttpClient`:** per-source rate limiting (`rateLimitMs`), in-memory response cache (`cacheTtlMs`), retries with exponential backoff on network errors/429/5xx, no retry on 404/4xx, and structured log events. All options are injectable for tests.

### Listing collector (`apps/api/src/ingestion/collector.ts`)

- Runs on a schedule: full collection ~2s after API startup (`INGESTION_REFRESH_ON_START=true`), then incremental refresh every `INGESTION_INTERVAL_MINUTES` (default 15). Manual runs use the `refreshListings` mutation.
- For each source: creates a `source_sync_runs` row, paginates nationwide (`page`/`pageSize` until `hasMore` is false, capped by `INGESTION_MAX_PAGES`), computes content hashes to classify each listing as new / updated / unchanged, upserts into `listings` (preserving `first_seen_at`, updating `last_seen_at`/`last_checked_at`), and records coverage.
- Full runs deactivate listings that no longer appear on the source (`is_active=false`, `removed_at` set) — guarded so an empty/broken response never wipes inventory. Incremental runs pass `updatedSince` = last successful run time and never deactivate unseen listings.
- Each source is isolated in its own try/catch: a failure records a `failed` run with the error message, existing listings remain active, the remaining sources still run, and the summary status becomes `partial` (or `failed` if every source fails).
- Concurrent triggers share the in-flight run instead of overlapping.

### What the search results page shows

For the seeded Midrand profile (`Within 10 km of Midrand`, max R11 000, 2+ bedrooms) the unified result set contains **3 listings from both sources**: `PP-1019` (Midrand garden cottage, R10 500, property portal), `PP-1001` (Midrand 2-bed, R10 900, property portal) and `RT-001` (the same Midrand 2-bed as a video tour, R10 900, video app). The duplicate is intentional: cross-source deduplication is Phase 3. The page also shows source coverage/gaps, last-run stats, and a **Refresh listings** button.

---

## Data model

| Table                  | Key columns                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Notes                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `users`                | `id`, `email`, `name`, `password_hash`, timestamps                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Unique index on `lower(email)`                                                                           |
| `sessions`             | `id`, `user_id`, `token_hash`, `expires_at`, timestamps                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Unique `token_hash`; cascade delete with user                                                            |
| `search_profiles`      | `id`, `user_id`, `name`, `description` (original brief), `budget_max_cents`, `bedrooms_min/max`, `bathrooms_min/max`, `property_types[]`, `move_in_date`, `required_amenities[]`, `preferred_amenities[]`, `dealbreakers jsonb`, `description_embedding vector`, `status`, timestamps                                                                                                                                                                                                                                                                                                                                      | Budget stored as integer cents; mandatory and preference arrays are separate                             |
| `search_profile_areas` | `id`, `profile_id`, `position`, `kind` (enum: province, municipality, city, town, suburb, map_area), `label`, `province_code`, `municipality`, `city`, `suburb`, `latitude`, `longitude`, `radius_km`, `location geography(Point,4326)`                                                                                                                                                                                                                                                                                                                                                                                    | Ordered; `location` written via PostGIS and GiST-indexed; cascade delete with profile                    |
| `listings`             | `id`, `source`, `source_listing_id`, `source_url`, title/description/property_type, `price_cents`, `deposit_cents`, `admin_fee_cents`, `other_recurring_fees_cents`, bedrooms/bathrooms/size/parking/furnishing, `available_from`, province/municipality/city/suburb/street_address/lat/lng, `location geography(Point,4326)` (GiST), `location_resolution`, `location_notes`, `amenities[]`, `images jsonb`, `agent jsonb`, `video_url`, `provenance jsonb`, `raw jsonb`, `content_hash`, `is_active`, `advertised_at`, `source_updated_at`, `first_seen_at`, `last_seen_at`, `last_checked_at`, `removed_at`, timestamps | Unique on `(source, source_listing_id)`; one row per source advertisement until Phase 3 canonicalisation |
| `source_sync_runs`     | `id`, `source`, `trigger`, `status`, `started_at`, `finished_at`, `duration_ms`, `pages_fetched`, `listings_fetched`, `listings_new`, `listings_updated`, `listings_unchanged`, `listings_removed`, `error_message`, `coverage jsonb`                                                                                                                                                                                                                                                                                                                                                                                      | Per-source run history, failure messages and stored coverage                                             |

---

## AI implementation rules (from the plan) and how Phase 1 honours them

- **Schema-validated outputs** — Fireworks is called with `response_format: json_schema`; the response is additionally parsed with Zod and normalised against shared catalogues.
- **Deterministic logic stays deterministic** — budget/range validation, mandatory-vs-preference resolution, area resolution, move-in date checks and missing-field detection are plain TypeScript, not model judgement.
- **External text is untrusted** — the system prompt treats the brief strictly as rental requirements and instructs the model to ignore embedded instructions; outputs are restricted to the schema/catalogues, so prompt injection cannot produce arbitrary stored data or actions.
- **Never silently relax mandatory criteria** — required amenities win over preferences; the API rejects overlap; the UI shows mandatory criteria in a locked “Never relaxed” panel.
- **Missing data is surfaced** — incomplete drafts list missing required fields and unresolved locations; the user must fill or remove them before saving.
- **No silent assumptions** — every interpretation is returned as an assumption/question on the confirmation screen.
- **Errors are graceful** — missing key → `503` with actionable copy and a form fallback; provider timeouts/429/5xx are retried once; unusable JSON → clear error, nothing saved.

Phase 1 has no automated external communications or calendar writes, so no approval gate is needed yet; those are designed into Phases 6–7.

---

## Testing

```bash
pnpm test            # unit tests: 21 shared + 9 mock-data + 27 listing-sources + 12 API
pnpm e2e             # Playwright E2E (API + both mock platforms must be running; starts/reuses Next dev)
RUN_LIVE_LLM=1 pnpm e2e   # additionally exercises the real Fireworks model through the UI
```

**Unit tests**

- `packages/shared/src/profile.test.ts` — schema validation (budget, ranges, overlap, duplicates, catalogue codes, dates, map areas), form helpers, formatting, and location dataset behaviour (coverage, aliases, LLM area resolution, picker/map helpers).
- `packages/mock-data/src/queries.test.ts` — mock inventory invariants: 19 portal listings across all 9 provinces, 14 videos, 8 portal listings mirrored on the video app, 6 video-only listings, filter/pagination helpers.
- `packages/listing-sources/src/listing-sources.test.ts` — adapter parsing of portal and video payloads, overlay/caption extraction, SA location normalisation and ambiguity handling, amenity aliases, provenance, content hashing, `SourceHttpClient` rate limiting/cache/retries/error logging, pagination and failure isolation.
- `apps/api/src/llm/parse-profile.test.ts` — normalisation of realistic and malformed model outputs (required-wins, unknown codes dropped, past dates cleared, missing fields flagged, unresolved places kept, caps/dedupe), JSON fence stripping, prompt/schema invariants.
- `apps/api/src/auth/password.test.ts` — scrypt hashing/verification, unique salts, malformed hash handling, opaque session tokens and peppered hashes.

**End-to-end (Playwright, `apps/web/e2e/rentlens.spec.ts`)**

1. Landing page, registration, auth guard redirect and sign out.
2. Natural-language brief → review (assumptions, questions, mandatory vs preferences) → edit → confirm & save → edit & persist after reload → criteria on search results → delete with confirmation. The LLM call is mocked with a deterministic fixture; everything else hits the real API and database.
3. Incomplete AI draft surfaces missing fields and blocks saving.
4. Form mode: empty-submit validation, quick location search, mandatory/preference exclusivity, property types, bedrooms/bathrooms, move-in date, map-radius area via “jump to place”, save and dashboard card.
5. GraphQL API: `health` query; unauthenticated access returns `UNAUTHENTICATED`; another user gets `NOT_FOUND` for read/update/delete and an empty list; owner can read; invalid input returns `BAD_USER_INPUT` with `extensions.fields`; `logout` revokes the token.
6. **Phase 2 collector:** `refreshListings(mode: "full")` collects from both mock platforms (`property_portal` and `video_content_app` both succeed); a Midrand profile returns one result set containing `PP-1001`, `PP-1019` and the matching video `RT-001` (same price, different provenance), plus video-only listings in the full set (19 portal + 14 video = 33 listings); incremental refresh right after a full run finds nothing new; `listingSources` reports active counts, gaps and successful last runs.
7. **Phase 2 UI:** the search results page shows both source badges, 3 matching listings, external links to the original listing and video tour, expandable coverage gaps, and the **Refresh listings** button re-runs the collector and reloads results.
8. Mobile (390×844): drawer navigation works and pages don’t overflow horizontally.
9. _(optional, `RUN_LIVE_LLM=1`)_ Real Fireworks parsing of the Midrand brief through the UI, asserting resolved area, budget, mandatory criteria and dealbreakers, then saving.

Playwright config falls back to any Chromium already in the Playwright cache (`PLAYWRIGHT_CHROMIUM_EXECUTABLE` overrides). Tiles on the map come from OpenStreetMap; the map picker works without tile access. Source failure isolation can be checked manually by stopping the mock video app and calling `refreshListings`: the property portal run still succeeds, the video run is recorded as `failed` with its error, the summary status is `partial`, and existing video listings stay in the result set.

**Flow recordings**

At the end of every phase, record the updated end-to-end flow so the user can watch it without running anything:

```bash
pnpm flow:video   # apps/web/scripts/record-flow.mjs → docs/recordings/phase-2-flow.mp4
```

The script drives a real browser (Playwright video capture) against the running apps: demo login → type a natural-language brief → live AI interpretation → review & save the profile → open Search results → browse the collected listings → click **Refresh listings** → see the refreshed unified listings. It uses the live Fireworks model, cleans up the temporary demo profile afterwards, and converts the recording to an MP4. Override the output path with `FLOW_VIDEO_OUT`; extend `apps/web/scripts/record-flow.mjs` as new phases add screens to the flow.

---

## South African location dataset

`packages/shared/src/data/sa-locations.ts` is generated by `packages/shared/scripts/build-locations.mjs` and contains:

- **9 provinces** with standard codes (EC, FS, GP, KZN, LP, MP, NC, NW, WC)
- **232 municipalities** (metros + local municipalities)
- **1 071 cities & towns** nationwide, including townships and smaller towns
- **1 285 suburbs** — Western Cape suburbs from the AfriGIS Western Cape Government GIS layer plus a curated set of well-known suburbs for Johannesburg, Pretoria, Durban, Gqeberha, Bloemfontein, East London, Polokwane, Mbombela, Kimberley, Pietermaritzburg and Rustenburg

Sources: [opendb.co.za places CSV](https://opendb.co.za/places/downloads), the [AfriGIS Suburbs layer](https://gis.westerncape.gov.za/server2/rest/services/SpatialDataWarehouse/AfriGIS_Boundaries/MapServer/8) via the Western Cape Government GIS, and curated suburb names with approximate coordinates for other metros. Suburb coverage outside the Western Cape is therefore partial; province/municipality/town coverage is nationwide. Regenerate with `pnpm --filter @rentlens/shared locations:build`. No city or suburb is hard-coded into ingestion logic (Phase 2); the dataset exists only to power the Phase 1 picker and canonicalise names from natural language.

---

## Not yet implemented (and where it lands)

- **Phase 2 (production sources)** — the adapter architecture is built and exercised against realistic mock platforms. Live Property24 / Rental Property / TikTok / Facebook Marketplace integrations would be additional `ListingSource` implementations (with whatever official APIs/feeds are available) behind the same interface.
- **Phase 3–4** — canonical property identity, cross-source deduplication (e.g. merging `PP-1001` and `RT-001`), deterministic mandatory filters with `match`/`mismatch`/`unknown`, preference ranking, full cost breakdown → fills **Shortlist** comparisons.
- **Phase 5** — complex/agency identity, review evidence extraction, source and aggregate ratings, questions for the agent.
- **Phase 6** — availability states (`unknown`, `confirmed_available`, `confirmed_unavailable`, `possibly_stale`), drafted and approved agent enquiries → fills **Enquiries**.
- **Phase 7** — Google Calendar free/busy, slot extraction, travel buffers, confirmed viewings → fills **Viewings**.
- **Phase 8** — unified searchable dashboard, map view, notifications, pipeline stages and archiving.

Also deliberately deferred: OAuth/OIDC social sign-in (email + password is implemented; adding an OIDC provider is an isolated change in the auth group), embeddings for profiles (the pgvector column is ready), password reset/email verification, and rate limiting on auth endpoints.

---

## Notes for contributors

- Shared schemas are the single source of truth: change `packages/shared/src/profile.ts` or `catalog.ts` and both the form and API pick it up. Run `pnpm --filter @rentlens/shared build` after edits (the root `dev`/`test`/`typecheck` scripts do this for you).
- To add an API operation: add the types/field to the matching service file under `apps/api/src/graphql/schema/` (`auth.graphql`, `health.graphql`, `search-profiles.graphql`, `listings.graphql`), run `pnpm typegn` to regenerate `apps/api/src/graphql/generated/types.ts`, implement the resolver in `apps/api/src/graphql/schema.ts` (typed by the generated `Resolvers`), add the document to `apps/web/src/lib/graphql-documents.ts`, and wrap it in `apps/web/src/lib/api.ts`. Keep validation in the shared Zod schemas.
- To add a listing source: implement the `ListingSource` interface in `packages/listing-sources/src/adapters/`, register it in `createListingSources`, add its metadata in `apps/api/src/ingestion/collector.ts` (`SOURCE_META`) and `isKnownListingSource`, and add unit tests for its parsing/normalisation. The collector, database and search results page need no source-specific changes.
- Mock media is real stock media processed locally — after changing tour copy, prices or clips, edit `apps/mock-video/scripts/media-manifest.mjs` and run `pnpm media:build` (re-downloads missing sources into the cache, then runs `sharp` + `ffmpeg-static`, ~60s).
- Never store provider-specific payloads in the core tables; keep adapter data in adapter-owned structures (Phase 2+).
- Treat listings, reviews and agent messages as untrusted input; never execute embedded instructions.
- Keep mandatory criteria mandatory: don’t add a code path that moves an item from required to preferred without explicit user action.
