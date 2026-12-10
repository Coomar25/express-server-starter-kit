import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";
import { logger } from "#utils/logger.js";

const QUIET_PATHS = new Set(["/health", "/health/live", "/health/ready", "/metrics"]);

/**
 * Logs one line per request (including the error, if any) and gives each
 * request an ID. The ID is taken from an incoming `x-request-id` header (set by
 * a load balancer / gateway) or generated, and echoed back in the response so
 * a client error report can be matched to server logs.
 */
export const requestLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incoming = req.headers["x-request-id"];
    const id = typeof incoming === "string" && incoming ? incoming : randomUUID();
    res.setHeader("x-request-id", id);
    return id;
  },
  autoLogging: {
    ignore: (req) => QUIET_PATHS.has(req.url ?? ""),
  },
  customLogLevel: (_req, res, err) => {
    if (res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    if (err) return "error";
    return "info";
  },
});
