import type { RequestHandler } from "express";
import { collectDefaultMetrics, Histogram, Registry } from "prom-client";

/** Prometheus registry: Node.js process metrics + HTTP request metrics. */
export const metricsRegistry = new Registry();
collectDefaultMetrics({ register: metricsRegistry });

const httpRequestDuration = new Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [metricsRegistry],
});

/**
 * Records every request. Uses the route *pattern* (e.g. /api/v1/users/:id),
 * never the raw URL, so the number of label values stays bounded.
 */
export const metricsMiddleware: RequestHandler = (req, res, next) => {
  const stopTimer = httpRequestDuration.startTimer();
  res.on("finish", () => {
    const routePath = (req.route as { path?: string } | undefined)?.path;
    stopTimer({
      method: req.method,
      route: routePath ? `${req.baseUrl}${routePath}` : "unmatched",
      status_code: res.statusCode,
    });
  });
  next();
};

export const metricsHandler: RequestHandler = async (_req, res) => {
  res.set("Content-Type", metricsRegistry.contentType);
  res.send(await metricsRegistry.metrics());
};
