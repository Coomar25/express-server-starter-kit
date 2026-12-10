import { Router, type Express } from "express";
import { env } from "#config/env.js";
import type { Container } from "#container.js";
import { metricsHandler } from "#middlewares/metrics.js";
import authRouter from "./auth.route.js";
import docsRouter from "./docs.route.js";
import healthRouter from "./health.route.js";
import monitorRouter from "./monitor.route.js";
// @gen:imports — new route imports are added above this line by `npm run gen:controller`

/**
 * Mounts every route file. One route file per feature controller.
 * Infrastructure routes are unversioned; the API lives under /api/v1.
 */
export default function routes(app: Express, container: Container) {
  // Infrastructure
  app.use("/health", healthRouter(container));
  if (env.METRICS_ENABLED) app.get("/metrics", metricsHandler);
  if (env.DOCS_ENABLED) app.use("/docs", docsRouter());

  // API v1
  const v1 = Router();
  v1.use("/auth", authRouter(container));
  v1.use("/monitor", monitorRouter(container));
  // @gen:routes — new features are mounted above this line by `npm run gen:controller`

  app.use("/api/v1", v1);
}
