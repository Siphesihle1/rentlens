import { Schema } from "effect";

/**
 * Domain errors raised by Effect services and mapped to GraphQL error codes
 * (see graphql/errors.ts). They are transport-agnostic.
 */

export class ApiValidationError extends Schema.TaggedError<ApiValidationError>()("ApiValidationError", {
  message: Schema.String,
  fields: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.Array(Schema.String) })),
}) {}

export class UnauthorizedError extends Schema.TaggedError<UnauthorizedError>()("UnauthorizedError", {
  message: Schema.String,
}) {}

export class NotFoundError extends Schema.TaggedError<NotFoundError>()("NotFoundError", {
  message: Schema.String,
}) {}

export class ConflictError extends Schema.TaggedError<ConflictError>()("ConflictError", {
  message: Schema.String,
}) {}

export class LlmError extends Schema.TaggedError<LlmError>()("LlmError", {
  message: Schema.String,
}) {}

export class InternalError extends Schema.TaggedError<InternalError>()("InternalError", {
  message: Schema.String,
}) {}

export type ApiError =
  ApiValidationError | UnauthorizedError | NotFoundError | ConflictError | LlmError | InternalError;

export const isApiError = (value: unknown): value is ApiError =>
  value instanceof ApiValidationError ||
  value instanceof UnauthorizedError ||
  value instanceof NotFoundError ||
  value instanceof ConflictError ||
  value instanceof LlmError ||
  value instanceof InternalError;

/** Convert any thrown value into an ApiError without leaking internals. */
export function toApiError(error: unknown, context: string): ApiError {
  if (isApiError(error)) return error;
  const pgCode = (error as { code?: string } | null)?.code;
  if (pgCode === "23505") {
    return new ConflictError({ message: "That record already exists" });
  }
  if (pgCode === "22P02") {
    return new ApiValidationError({ message: "One of the identifiers is not valid" });
  }
  console.error(`[${context}]`, error);
  return new InternalError({ message: "Something went wrong on our side. Please try again." });
}
