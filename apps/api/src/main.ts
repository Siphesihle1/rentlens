import path from "node:path";
import { fileURLToPath } from "node:url";
import { Layer } from "effect";
import { NodeRuntime } from "@effect/platform-node";
import { makeGraphQLServerLayer } from "./graphql/server.js";

const here = path.dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile(path.resolve(here, "../../../.env"));
} catch {
  // Environment variables may be provided by the host / CI.
}

const port = Number(process.env.API_PORT ?? 4000);
const databaseUrl = process.env.DATABASE_URL ?? "postgres://rentlens:rentlens@localhost:5432/rentlens";

console.log(`RentLens GraphQL API starting on http://localhost:${port}/graphql (GraphiQL in a browser)`);
if (!process.env.FIREWORKS_API_KEY) {
  console.warn("FIREWORKS_API_KEY is not set — natural-language profile parsing will report as unavailable.");
}

Layer.launch(makeGraphQLServerLayer({ port, databaseUrl })).pipe(NodeRuntime.runMain);
