import { GraphQLError } from "graphql";

export type GraphQLErrorCode =
  "BAD_USER_INPUT" | "UNAUTHENTICATED" | "NOT_FOUND" | "CONFLICT" | "SERVICE_UNAVAILABLE" | "INTERNAL_SERVER_ERROR";

export interface GraphQLErrorExtensions {
  readonly code: GraphQLErrorCode;
  readonly fields?: Record<string, string[]>;
}

function tagOf(error: unknown): string | undefined {
  if (error && typeof error === "object" && "_tag" in error) {
    const tag = (error as { _tag?: unknown })._tag;
    return typeof tag === "string" ? tag : undefined;
  }
  return undefined;
}

/**
 * Map an Effect domain error (ApiValidationError, UnauthorizedError, …) to a
 * GraphQL error with a stable `extensions.code` and optional `extensions.fields`.
 */
export function toGraphQLError(error: unknown): GraphQLError {
  switch (tagOf(error)) {
    case "ApiValidationError": {
      const e = error as { message: string; fields?: Record<string, string[]> };
      return new GraphQLError(e.message, {
        extensions: { code: "BAD_USER_INPUT", fields: e.fields } satisfies GraphQLErrorExtensions,
      });
    }
    case "UnauthorizedError": {
      const e = error as { message: string };
      return new GraphQLError(e.message, { extensions: { code: "UNAUTHENTICATED" } satisfies GraphQLErrorExtensions });
    }
    case "NotFoundError": {
      const e = error as { message: string };
      return new GraphQLError(e.message, { extensions: { code: "NOT_FOUND" } satisfies GraphQLErrorExtensions });
    }
    case "ConflictError": {
      const e = error as { message: string };
      return new GraphQLError(e.message, { extensions: { code: "CONFLICT" } satisfies GraphQLErrorExtensions });
    }
    case "LlmError": {
      const e = error as { message: string };
      return new GraphQLError(e.message, {
        extensions: { code: "SERVICE_UNAVAILABLE" } satisfies GraphQLErrorExtensions,
      });
    }
    case "InternalError": {
      const e = error as { message: string };
      return new GraphQLError(e.message, {
        extensions: { code: "INTERNAL_SERVER_ERROR" } satisfies GraphQLErrorExtensions,
      });
    }
    default:
      console.error("[graphql] unexpected resolver error:", error);
      return new GraphQLError("Something went wrong on our side. Please try again.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" } satisfies GraphQLErrorExtensions,
      });
  }
}
