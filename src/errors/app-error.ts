/**
 * Base class for every error the API is allowed to show to clients.
 * Anything that is NOT an AppError is treated as a bug and returned as a
 * generic 500 so internal details never leak.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_ERROR",
    options?: { details?: unknown; cause?: unknown },
  ) {
    super(message, { cause: options?.cause });
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = options?.details;
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad request", details?: unknown) {
    super(message, 400, "BAD_REQUEST", { details });
  }
}

/** Request input failed schema validation. `details` lists every invalid field. */
export class ValidationError extends AppError {
  constructor(details: { path: string; message: string }[]) {
    super("Request validation failed", 400, "VALIDATION_ERROR", { details });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to do this") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, "NOT_FOUND");
  }
}

/** A dependency we call (e.g. an external API) failed or returned something unexpected. */
export class UpstreamError extends AppError {
  constructor(message: string, options?: { details?: unknown; cause?: unknown }) {
    super(message, 502, "UPSTREAM_ERROR", options);
  }
}

/** The service is running but cannot fulfil this request (e.g. missing credentials). */
export class ServiceUnavailableError extends AppError {
  constructor(message: string) {
    super(message, 503, "SERVICE_UNAVAILABLE");
  }
}
