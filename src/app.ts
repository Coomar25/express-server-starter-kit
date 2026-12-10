import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "#config/env.js";
import type { Container } from "#container.js";
import { errorHandler, notFoundHandler } from "#middlewares/error-handler.js";
import { metricsMiddleware } from "#middlewares/metrics.js";
import { apiRateLimit } from "#middlewares/rate-limit.js";
import { requestLogger } from "#middlewares/request-logger.js";
import routes from "#routes/index.js";

/**
 * Builds the Express app without starting it, so tests can drive it
 * in-memory with supertest and a fake container.
 */
export function createApp(container: Container): Express {
  const app = express();

  // Security & infrastructure
  app.set("trust proxy", env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
  app.use(requestLogger);
  if (env.METRICS_ENABLED) app.use(metricsMiddleware);

  // Body parsing (size-limited to avoid abuse)
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));

  // Rate limiting applies to the API only, not health checks / metrics
  app.use("/api", apiRateLimit);

  // Routes
  routes(app, container);

  // Must be last
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
