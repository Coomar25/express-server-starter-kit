import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError, NotFoundError } from "#errors/app-error.js";

/** Catches requests that matched no route. Must be registered after all routes. */
export const notFoundHandler: RequestHandler = (req) => {
  throw new NotFoundError(`Route ${req.method} ${req.path} not found`);
};

/** Errors thrown by Express itself / body-parser (e.g. malformed JSON) carry a status. */
function isClientHttpError(
  err: unknown,
): err is { status: number; message: string; expose: true } {
  return (
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    typeof err.status === "number" &&
    err.status >= 400 &&
    err.status < 500 &&
    "expose" in err &&
    err.expose === true
  );
}

/**
 * Central error handler. Every error ends up here and is turned into one
 * consistent JSON shape: { error: { code, message, details?, requestId } }.
 *
 * It does not log by itself: it attaches the error to `res.err`, and the
 * request logger writes ONE log line per request that includes it.
 * Must be the last middleware registered.
 */
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  const requestId = req.id as string; // always a string — see genReqId in request-logger.ts
  res.err = err instanceof Error ? err : new Error(String(err));

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined && { details: err.details }),
        requestId,
      },
    });
    return;
  }

  if (isClientHttpError(err)) {
    res.status(err.status).json({
      error: { code: "BAD_REQUEST", message: err.message, requestId },
    });
    return;
  }

  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Internal server error", requestId },
  });
};
