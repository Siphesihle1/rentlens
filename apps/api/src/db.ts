import { Context, Effect, Layer } from "effect";
import { createDatabaseClient, type DatabaseClient } from "@rentlens/db";

export class Database extends Context.Tag("@rentlens/Database")<Database, DatabaseClient>() {}

export const makeDatabaseLive = (connectionString: string) =>
  Layer.scoped(
    Database,
    Effect.acquireRelease(
      Effect.sync(() => createDatabaseClient(connectionString)),
      ({ pool }) => Effect.promise(() => pool.end()),
    ),
  );
