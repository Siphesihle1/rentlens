import { Cause, Effect, Exit, Option } from "effect";
import { createSchema } from "graphql-yoga";
import {
  loginRequestSchema,
  parseDescriptionRequestSchema,
  registerRequestSchema,
  searchProfileInputSchema,
  type LoginRequest,
  type RegisterRequest,
  type SearchArea,
  type SearchProfileInput,
} from "@rentlens/shared";
import { LISTING_SOURCE_IDS, type SourceCoverage } from "@rentlens/listing-sources";
import type { UserRow } from "@rentlens/db";
import { AppConfig } from "../config.js";
import { Database } from "../db.js";
import {
  ApiValidationError,
  ConflictError,
  LlmError,
  NotFoundError,
  UnauthorizedError,
  toApiError,
  type ApiError,
} from "../errors.js";
import { hashPassword, verifyPassword } from "../auth/password.js";
import { createSessionToken, hashSessionToken, resolveUserFromToken } from "../auth/session.js";
import {
  createUser,
  deleteExpiredSessions,
  deleteSessionByTokenHash,
  findUserByEmail,
  insertSession,
  toUserDto,
} from "../repositories/users.js";
import { createProfile, deleteProfile, getProfile, listProfiles, updateProfile } from "../repositories/profiles.js";
import {
  getActiveListingCounts,
  getLastSuccessfulSyncRun,
  getLatestSyncRun,
  getListingById,
  listSyncRuns,
  searchListings,
  toListingDto,
  toSyncRunDto,
} from "../repositories/listings.js";
import { isKnownListingSource, runIngestion, SOURCE_META } from "../ingestion/collector.js";
import { LlmRequestError } from "../llm/client.js";
import { parseProfileWithLlm } from "../llm/parse-profile.js";
import type { GraphQLContext } from "./context.js";
import type { MutationResolvers, QueryResolvers, Resolvers } from "./generated/types.js";
import { loadTypeDefs } from "./load-type-defs.js";
import { toGraphQLError } from "./errors.js";

export interface GraphQLRuntime {
  runPromiseExit<A, E>(effect: Effect.Effect<A, E, AppConfig | Database>): Promise<Exit.Exit<A, E>>;
}

type ResolverEffect<A> = Effect.Effect<A, ApiError, AppConfig | Database>;

const runDb = <A>(context: string, f: () => Promise<A>): Effect.Effect<A, ApiError> =>
  Effect.tryPromise({ try: f, catch: (error) => toApiError(error, context) });

function validate<T>(
  schema: {
    safeParse(
      input: unknown,
    ): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };
  },
  input: unknown,
): Effect.Effect<T, ApiValidationError> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return Effect.succeed(parsed.data);
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.map(String).join(".") || "_root";
    (fields[key] ??= []).push(issue.message);
  }
  return Effect.fail(
    new ApiValidationError({
      message: parsed.error.issues[0]?.message ?? "Please check the highlighted fields",
      fields,
    }),
  );
}

/** GraphQL nullable inputs arrive as `undefined` when omitted; normalise to `null` for Zod. */
function normalizeProfileInput(raw: unknown): unknown {
  const input = (raw ?? {}) as Record<string, unknown>;
  const areas = Array.isArray(input.areas) ? input.areas : [];
  const dealbreakers = Array.isArray(input.dealbreakers) ? input.dealbreakers : [];
  return {
    name: input.name,
    description: input.description ?? null,
    areas: areas.map((rawArea) => {
      const area = (rawArea ?? {}) as Record<string, unknown>;
      return {
        kind: area.kind,
        label: area.label,
        provinceCode: area.provinceCode ?? null,
        municipality: area.municipality ?? null,
        city: area.city ?? null,
        suburb: area.suburb ?? null,
        latitude: area.latitude ?? null,
        longitude: area.longitude ?? null,
        radiusKm: area.radiusKm ?? null,
      };
    }),
    budgetMaxZar: input.budgetMaxZar,
    bedroomsMin: input.bedroomsMin,
    bedroomsMax: input.bedroomsMax ?? null,
    bathroomsMin: input.bathroomsMin,
    bathroomsMax: input.bathroomsMax ?? null,
    propertyTypes: Array.isArray(input.propertyTypes) ? input.propertyTypes : [],
    moveInDate: input.moveInDate ?? null,
    requiredAmenities: Array.isArray(input.requiredAmenities) ? input.requiredAmenities : [],
    preferredAmenities: Array.isArray(input.preferredAmenities) ? input.preferredAmenities : [],
    dealbreakers: dealbreakers.map((rawDealbreaker) => {
      const d = (rawDealbreaker ?? {}) as Record<string, unknown>;
      return { code: d.code, label: d.label, kind: d.kind };
    }),
  };
}

export function createGraphQLSchema(runtime: GraphQLRuntime) {
  async function run<A>(effect: ResolverEffect<A>): Promise<A> {
    const exit = await runtime.runPromiseExit(effect);
    if (Exit.isSuccess(exit)) return exit.value;
    // Typed failures carry our tagged domain errors; defects are mapped to a generic 500.
    const failure = Cause.failureOption(exit.cause);
    throw toGraphQLError(Option.isSome(failure) ? failure.value : Cause.squash(exit.cause));
  }

  const authed = <A>(context: GraphQLContext, handler: (user: UserRow) => ResolverEffect<A>): ResolverEffect<A> =>
    Effect.gen(function* () {
      const user = yield* resolveUserFromToken(context.token);
      return yield* handler(user);
    });

  const query: QueryResolvers<GraphQLContext> = {
    health: () =>
      run(
        Effect.gen(function* () {
          const config = yield* AppConfig;
          const { pool } = yield* Database;
          const databaseOk = yield* Effect.tryPromise({
            try: () => pool.query("select 1"),
            catch: () => new Error("database unreachable"),
          }).pipe(
            Effect.match({
              onFailure: () => false,
              onSuccess: () => true,
            }),
          );
          return {
            status: databaseOk ? "ok" : "degraded",
            database: databaseOk ? "ok" : "unreachable",
            llm: config.llm ? "configured" : "not_configured",
            version: config.version,
            time: new Date().toISOString(),
          };
        }),
      ),

    me: (_parent, _args, context) => run(authed(context, (user) => Effect.succeed(toUserDto(user)))),

    searchProfiles: (_parent, _args, context) =>
      run(
        authed(context, (user) =>
          Effect.gen(function* () {
            const { db } = yield* Database;
            return yield* runDb("profiles.list", () => listProfiles(db, user.id));
          }),
        ),
      ),

    searchProfile: (_parent, args, context) =>
      run(
        authed(context, (user) =>
          Effect.gen(function* () {
            const { db } = yield* Database;
            return yield* runDb("profiles.get", () => getProfile(db, user.id, String(args.id ?? "")));
          }),
        ),
      ),

    listingSources: (_parent, _args, context) =>
      run(
        authed(context, () =>
          Effect.gen(function* () {
            const { db } = yield* Database;
            const counts = yield* runDb("listings.counts", () => getActiveListingCounts(db));
            const statuses = [];
            for (const sourceId of LISTING_SOURCE_IDS) {
              const lastRun = yield* runDb("listings.lastRun", () => getLatestSyncRun(db, sourceId));
              const lastSuccess = yield* runDb("listings.lastSuccess", () => getLastSuccessfulSyncRun(db, sourceId));
              const coverage = (lastSuccess?.coverage ?? lastRun?.coverage ?? null) as unknown as SourceCoverage | null;
              const meta = SOURCE_META[sourceId];
              statuses.push({
                source: sourceId,
                displayName: meta.displayName,
                kind: meta.kind,
                activeListings: counts[sourceId] ?? 0,
                lastRun: lastRun ? toSyncRunDto(lastRun) : null,
                lastSuccessfulRun: lastSuccess ? toSyncRunDto(lastSuccess) : null,
                coverage: coverage ?? null,
                gaps: coverage?.gaps ?? [],
              });
            }
            return statuses;
          }),
        ),
      ),

    listings: (_parent, args, context) =>
      run(
        authed(context, (user) =>
          Effect.gen(function* () {
            const input = (args.input ?? {}) as {
              profileId?: string | null;
              page?: number | null;
              pageSize?: number | null;
              provinceCode?: string | null;
              city?: string | null;
              suburb?: string | null;
              minPriceZar?: number | null;
              maxPriceZar?: number | null;
              bedroomsMin?: number | null;
              propertyTypes?: string[] | null;
              query?: string | null;
              includeInactive?: boolean | null;
            };
            const { db } = yield* Database;
            let profileBudgetZar: number | null = null;
            let profileAreas: SearchArea[] | null = null;
            if (input.profileId) {
              const profile = yield* runDb("listings.profile", () => getProfile(db, user.id, String(input.profileId)));
              profileBudgetZar = profile.budgetMaxZar;
              profileAreas = profile.areas;
            }
            const page = yield* runDb("listings.search", () =>
              searchListings(db, {
                profileBudgetZar,
                profileAreas,
                provinceCode: input.provinceCode ?? null,
                city: input.city ?? null,
                suburb: input.suburb ?? null,
                minPriceZar: input.minPriceZar ?? null,
                maxPriceZar: input.maxPriceZar ?? null,
                bedroomsMin: input.bedroomsMin ?? null,
                propertyTypes: input.propertyTypes ?? null,
                query: input.query ?? null,
                includeInactive: input.includeInactive ?? false,
                page: input.page ?? 1,
                pageSize: input.pageSize ?? 12,
              }),
            );
            const coverageNotes: string[] = [];
            for (const sourceId of LISTING_SOURCE_IDS) {
              const lastSuccess = yield* runDb("listings.coverage", () => getLastSuccessfulSyncRun(db, sourceId)).pipe(
                Effect.catchAll(() => Effect.succeed(undefined)),
              );
              const coverage = (lastSuccess?.coverage ?? null) as unknown as SourceCoverage | null;
              for (const gap of coverage?.gaps ?? []) {
                coverageNotes.push(`${SOURCE_META[sourceId].displayName}: ${gap}`);
              }
            }
            return { ...page, coverageNotes };
          }),
        ),
      ),

    listing: (_parent, args, context) =>
      run(
        authed(context, () =>
          Effect.gen(function* () {
            const { db } = yield* Database;
            const row = yield* runDb("listings.get", () => getListingById(db, String(args.id ?? "")));
            if (!row) return yield* Effect.fail(new NotFoundError({ message: "Listing not found" }));
            return toListingDto(row);
          }),
        ),
      ),

    sourceSyncRuns: (_parent, args, context) =>
      run(
        authed(context, () =>
          Effect.gen(function* () {
            const { db } = yield* Database;
            const rows = yield* runDb("listings.runs", () =>
              listSyncRuns(db, { source: args.source ?? null, limit: args.limit ?? 20 }),
            );
            return rows.map(toSyncRunDto);
          }),
        ),
      ),
  };

  const mutation: MutationResolvers<GraphQLContext> = {
    register: (_parent, args, _context) =>
      run(
        Effect.gen(function* () {
          const parsed = yield* validate<RegisterRequest>(registerRequestSchema, args.input);
          const { db } = yield* Database;
          const config = yield* AppConfig;
          const existing = yield* runDb("auth.register.find", () => findUserByEmail(db, parsed.email));
          if (existing) {
            return yield* Effect.fail(
              new ConflictError({ message: "An account with this email already exists. Try signing in instead." }),
            );
          }
          const passwordHash = yield* Effect.tryPromise({
            try: () => hashPassword(parsed.password),
            catch: (error) => toApiError(error, "auth.register.hash"),
          });
          const user = yield* runDb("auth.register.create", () =>
            createUser(db, { email: parsed.email, name: parsed.name, passwordHash }),
          );
          const session = createSessionToken(config.sessionSecret);
          yield* runDb("auth.register.session", () =>
            insertSession(db, { userId: user.id, tokenHash: session.tokenHash, expiresAt: session.expiresAt }),
          );
          return { user: toUserDto(user), token: session.token, expiresAt: session.expiresAt.toISOString() };
        }),
      ),

    login: (_parent, args, _context) =>
      run(
        Effect.gen(function* () {
          const parsed = yield* validate<LoginRequest>(loginRequestSchema, args.input);
          const { db } = yield* Database;
          const config = yield* AppConfig;
          const user = yield* runDb("auth.login.find", () => findUserByEmail(db, parsed.email));
          const invalid = new UnauthorizedError({ message: "Incorrect email or password" });
          if (!user) return yield* Effect.fail(invalid);
          const ok = yield* Effect.promise(() => verifyPassword(parsed.password, user.passwordHash));
          if (!ok) return yield* Effect.fail(invalid);
          const session = createSessionToken(config.sessionSecret);
          yield* runDb("auth.login.session", () =>
            insertSession(db, { userId: user.id, tokenHash: session.tokenHash, expiresAt: session.expiresAt }),
          );
          yield* runDb("auth.login.cleanup", () => deleteExpiredSessions(db, new Date())).pipe(
            Effect.catchAll(() => Effect.void),
          );
          return { user: toUserDto(user), token: session.token, expiresAt: session.expiresAt.toISOString() };
        }),
      ),

    logout: (_parent, _args, context) =>
      run(
        authed(context, () =>
          Effect.gen(function* () {
            const token = context.token;
            if (!token) return yield* Effect.fail(new UnauthorizedError({ message: "Sign in to continue" }));
            const config = yield* AppConfig;
            const { db } = yield* Database;
            yield* runDb("auth.logout", () =>
              deleteSessionByTokenHash(db, hashSessionToken(token, config.sessionSecret)),
            );
            return { ok: true };
          }),
        ),
      ),

    parseSearchDescription: (_parent, args, context) =>
      run(
        authed(context, () =>
          Effect.gen(function* () {
            const parsed = yield* validate(parseDescriptionRequestSchema, { description: args.description });
            const config = yield* AppConfig;
            if (!config.llm) {
              return yield* Effect.fail(
                new LlmError({
                  message:
                    "Natural-language parsing isn't configured on this server (missing FIREWORKS_API_KEY). You can still build your profile with the form.",
                }),
              );
            }
            const llm = config.llm;
            const result = yield* Effect.tryPromise({
              try: () => parseProfileWithLlm(llm, parsed.description),
              catch: (error) => {
                if (error instanceof LlmRequestError) {
                  console.error("[llm.parse] request failed:", error.message);
                  return new LlmError({
                    message:
                      "The AI service is temporarily unavailable. Please try again, or build the profile with the form.",
                  });
                }
                console.error("[llm.parse] could not normalise response:", error);
                return new LlmError({
                  message:
                    "We couldn't turn that description into a profile. Try rephrasing it or use the form instead.",
                });
              },
            });
            return {
              draft: result.draft,
              meta: { model: result.model, durationMs: result.durationMs, parsedAt: result.parsedAt },
            };
          }),
        ),
      ),

    createSearchProfile: (_parent, args, context) =>
      run(
        authed(context, (user) =>
          Effect.gen(function* () {
            const parsed = yield* validate<SearchProfileInput>(
              searchProfileInputSchema,
              normalizeProfileInput(args.input),
            );
            const { db } = yield* Database;
            return yield* runDb("profiles.create", () => createProfile(db, user.id, parsed));
          }),
        ),
      ),

    updateSearchProfile: (_parent, args, context) =>
      run(
        authed(context, (user) =>
          Effect.gen(function* () {
            const parsed = yield* validate<SearchProfileInput>(
              searchProfileInputSchema,
              normalizeProfileInput(args.input),
            );
            const { db } = yield* Database;
            return yield* runDb("profiles.update", () => updateProfile(db, user.id, String(args.id ?? ""), parsed));
          }),
        ),
      ),

    deleteSearchProfile: (_parent, args, context) =>
      run(
        authed(context, (user) =>
          Effect.gen(function* () {
            const id = String(args.id ?? "");
            const { db } = yield* Database;
            yield* runDb("profiles.remove", () => deleteProfile(db, user.id, id));
            return { ok: true, id };
          }),
        ),
      ),

    refreshListings: (_parent, args, context) =>
      run(
        authed(context, () =>
          Effect.gen(function* () {
            const requested = (args.sources ?? []).filter(
              (source): source is string => typeof source === "string" && isKnownListingSource(source),
            );
            const mode = args.mode === "incremental" ? "incremental" : "full";
            return yield* runIngestion({
              sources: requested.length > 0 ? requested : null,
              mode,
              trigger: "manual",
            });
          }),
        ),
      ),
  };

  const resolvers: Resolvers<GraphQLContext> = { Query: query, Mutation: mutation };
  return createSchema({
    typeDefs: loadTypeDefs(),
    resolvers,
  });
}
