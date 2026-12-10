import { rateLimit } from "express-rate-limit";
import { env } from "#config/env.js";
import { AppError } from "#errors/app-error.js";

/**
 * Per-IP rate limit for the API. Uses in-memory storage, which is fine for a
 * single instance. When running several instances, plug in a shared store
 * (e.g. rate-limit-redis) so the limit is enforced across all of them.
 */
export const apiRateLimit = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError("Too many requests, please try again later", 429, "RATE_LIMITED"));
  },
});
