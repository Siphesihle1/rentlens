import { createServer } from "node:http";
import { Duration, Effect, Layer, ManagedRuntime } from "effect";
import { HttpRouter, HttpServer, HttpServerRequest, HttpServerResponse } from "@effect/platform";
import { NodeHttpServer } from "@effect/platform-node";
import { createYoga } from "graphql-yoga";
import { AppConfig, AppConfigLive } from "../config.js";
import { makeDatabaseLive } from "../db.js";
import { runIngestion } from "../ingestion/collector.js";
import { extractTokenFromWebRequest, type GraphQLContext } from "./context.js";
import { createGraphQLSchema, type GraphQLRuntime } from "./schema.js";

/**
 * The API is a single GraphQL endpoint at /graphql, served by GraphQL Yoga
 * through Effect's HTTP router. GET /graphql serves the GraphiQL IDE; POST
 * /graphql executes queries and mutations. All business logic runs in Effect
 * services/repositories via a shared ManagedRuntime.
 *
 * A scoped scheduler also runs the listing collector on startup (optional) and
 * at a configurable interval, using incremental refreshes after the first run.
 */
export function makeGraphQLServerLayer(options: { port: number; databaseUrl: string }) {
  const infraLayer = Layer.mergeAll(AppConfigLive, makeDatabaseLive(options.databaseUrl));
  const runtime = ManagedRuntime.make(infraLayer) as unknown as GraphQLRuntime;

  const yoga = createYoga({
    schema: createGraphQLSchema(runtime),
    graphqlEndpoint: "/graphql",
    graphiql: true,
    landingPage: false,
    context: ({ request }): GraphQLContext => ({ token: extractTokenFromWebRequest(request) }),
  });

  const router = HttpRouter.empty.pipe(
    HttpRouter.all(
      "/graphql",
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        const webRequest = yield* HttpServerRequest.toWeb(request);
        const response = yield* Effect.promise(() => Promise.resolve(yoga.fetch(webRequest)));
        return HttpServerResponse.fromWeb(response);
      }),
    ),
    HttpRouter.get(
      "/",
      Effect.succeed(
        HttpServerResponse.text(
          "RentLens GraphQL API. Open /graphql in a browser for GraphiQL, or POST GraphQL requests to /graphql.",
        ),
      ),
    ),
  );

  const appLayer = Layer.unwrapEffect(
    HttpRouter.toHttpApp(router).pipe(Effect.map((httpApp) => HttpServer.serve(httpApp))),
  );

  const httpLayer = appLayer.pipe(
    HttpServer.withLogAddress,
    Layer.provide(NodeHttpServer.layer(createServer, { port: options.port })),
  );

  const runSafely = (trigger: "startup" | "scheduled") =>
    runIngestion({ trigger, mode: trigger === "scheduled" ? "incremental" : "full" }).pipe(
      Effect.asVoid,
      Effect.catchAllDefect((defect) =>
        Effect.sync(() => console.error("[ingestion:scheduler] unexpected defect:", defect)),
      ),
    );

  const schedulerLayer = Layer.scopedDiscard(
    Effect.gen(function* () {
      const config = yield* AppConfig;
      if (config.ingestion.refreshOnStart) {
        yield* Effect.forkScoped(Effect.sleep(Duration.seconds(2)).pipe(Effect.zipRight(runSafely("startup"))));
      }
      if (config.ingestion.intervalMinutes > 0) {
        const interval = Duration.minutes(config.ingestion.intervalMinutes);
        yield* Effect.forkScoped(Effect.forever(Effect.sleep(interval).pipe(Effect.zipRight(runSafely("scheduled")))));
      }
    }),
  ).pipe(Layer.provide(infraLayer));

  return Layer.mergeAll(httpLayer, schedulerLayer);
}
