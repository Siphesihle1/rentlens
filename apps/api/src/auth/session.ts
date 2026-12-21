import { createHash, randomBytes } from "node:crypto";
import { Effect } from "effect";
import { and, eq, gt } from "drizzle-orm";
import { sessions, users, type UserRow } from "@rentlens/db";
import { AppConfig } from "../config.js";
import { Database } from "../db.js";
import { InternalError, UnauthorizedError, toApiError } from "../errors.js";

export const SESSION_COOKIE_NAME = "rentlens_session";
export const SESSION_TTL_DAYS = 30;

export function hashSessionToken(token: string, secret: string): string {
  return createHash("sha256").update(`${token}.${secret}`).digest("hex");
}

export interface SessionInfo {
  readonly token: string;
  readonly tokenHash: string;
  readonly expiresAt: Date;
}

export function createSessionToken(secret: string): SessionInfo {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  return { token, tokenHash: hashSessionToken(token, secret), expiresAt };
}

/**
 * Resolve the authenticated user from a bearer/cookie session token.
 * Sessions are opaque random tokens; only their peppered SHA-256 hash is stored.
 */
export const resolveUserFromToken = (
  token: string | null,
): Effect.Effect<UserRow, UnauthorizedError | InternalError, Database | AppConfig> =>
  Effect.gen(function* () {
    if (!token) {
      return yield* Effect.fail(new UnauthorizedError({ message: "Sign in to continue" }));
    }
    const config = yield* AppConfig;
    const { db } = yield* Database;
    const tokenHash = hashSessionToken(token, config.sessionSecret);
    const now = new Date().toISOString();
    const rows = yield* Effect.tryPromise({
      try: () =>
        db
          .select({ user: users })
          .from(sessions)
          .innerJoin(users, eq(users.id, sessions.userId))
          .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
          .limit(1),
      catch: (error) => {
        const mapped = toApiError(error, "auth.resolveUser");
        return mapped instanceof UnauthorizedError
          ? mapped
          : new InternalError({ message: "Could not verify your session" });
      },
    });
    const row = rows[0];
    if (!row) {
      return yield* Effect.fail(new UnauthorizedError({ message: "Your session has expired. Please sign in again." }));
    }
    return row.user;
  });
