/**
 * Server-side GraphQL helper for Next.js route handlers (the BFF auth routes).
 * Talks to the Effect GraphQL API directly and normalises GraphQL errors into
 * an HTTP status + message for the browser.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

const STATUS_BY_CODE: Record<string, number> = {
  BAD_USER_INPUT: 400,
  GRAPHQL_VALIDATION_FAILED: 400,
  GRAPHQL_PARSE_FAILED: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  SERVICE_UNAVAILABLE: 503,
  INTERNAL_SERVER_ERROR: 500,
};

export interface ServerGraphQLError {
  readonly message: string;
  readonly status: number;
  readonly code?: string;
  readonly fields?: Record<string, string[]>;
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{
    message?: string;
    extensions?: { code?: string; fields?: Record<string, string[]> };
  }>;
}

export async function serverGraphql<T>(
  query: string,
  variables: Record<string, unknown> = {},
  options: { token?: string } = {},
): Promise<{ data?: T; error?: ServerGraphQLError }> {
  try {
    const response = await fetch(`${API_URL}/graphql`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as GraphQLResponse<T> | null;
    const gqlError = payload?.errors?.[0];
    if (gqlError) {
      const code = gqlError.extensions?.code;
      return {
        error: {
          message: gqlError.message ?? "Request failed",
          status: code ? (STATUS_BY_CODE[code] ?? 500) : response.ok ? 500 : response.status,
          code,
          fields: gqlError.extensions?.fields,
        },
      };
    }
    if (!response.ok || !payload?.data) {
      return { error: { message: "The API returned an unexpected response.", status: response.status || 502 } };
    }
    return { data: payload.data };
  } catch {
    return {
      error: {
        message: "Can't reach the RentLens API. Make sure the API server is running on port 4000.",
        status: 502,
      },
    };
  }
}
