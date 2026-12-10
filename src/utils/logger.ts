import { pino } from "pino";
import { env } from "#config/env.js";

/**
 * Structured JSON logs in production (ready for Datadog, ELK, CloudWatch, ...),
 * human-readable coloured output in development.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie"],
    censor: "[REDACTED]",
  },
  ...(env.NODE_ENV === "development" && {
    transport: {
      target: "pino-pretty",
      options: { colorize: true, translateTime: "SYS:HH:MM:ss" },
    },
  }),
});

export type Logger = typeof logger;
