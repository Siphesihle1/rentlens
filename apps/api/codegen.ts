import type { CodegenConfig } from "@graphql-codegen/cli";

/**
 * GraphQL Code Generator config.
 * Reads the per-service SDL files and writes TypeScript schema + resolver types.
 * Run `pnpm typegn` (repo root) after changing any .graphql file.
 */
const config: CodegenConfig = {
  schema: "./src/graphql/schema/*.graphql",
  generates: {
    "./src/graphql/generated/types.ts": {
      plugins: ["typescript", "typescript-resolvers"],
      config: {
        useTypeImports: true,
        contextType: "../context.js#GraphQLContext",
        enumsAsTypes: true,
        skipTypename: true,
        maybeValue: "T | null",
        avoidOptionals: {
          field: true,
          inputValue: false,
          object: false,
          defaultValue: false,
          resolvers: false,
        },
        scalars: {
          ID: "string",
        },
      },
    },
  },
  ignoreNoDocuments: true,
};

export default config;
