import "dotenv/config";
import { z } from "zod";

/**
 * Single source of truth for configuration.
 * The process refuses to start if anything here is missing or invalid,
 * so the rest of the codebase never reads `process.env` directly.
 */

/** Treat `KEY=` (empty) the same as an unset variable. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const EnvSchema = z.object({
  // ── Server ────────────────────────────────────────────────────────────────
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),

  /**
   * Express "trust proxy" setting. Use the number of proxies in front of the
   * app (e.g. 1 behind a single load balancer), "true", "false", or a
   * comma-separated list of trusted IPs / subnets / "loopback".
   */
  TRUST_PROXY: z
    .string()
    .default("loopback")
    .transform((value): boolean | number | string => {
      if (value === "true") return true;
      if (value === "false") return false;
      if (/^\d+$/.test(value)) return Number(value);
      return value;
    }),

  // ── Security ──────────────────────────────────────────────────────────────
  /** Comma-separated list of origins allowed to call the API from a browser. */
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3001")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.url())),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),

  /** Secret used to sign/verify JWTs. Auth-protected routes return 503 without it. */
  JWT_SECRET: optional(z.string().min(32, "JWT_SECRET must be at least 32 characters")),
  JWT_EXPIRES_IN: z.string().default("1h"),

  // ── Features ──────────────────────────────────────────────────────────────
  /** Swagger UI at /docs. Defaults to on, except in production. */
  DOCS_ENABLED: optional(z.stringbool()),
  /** Prometheus metrics at /metrics. */
  METRICS_ENABLED: z.stringbool().default(true),
  /** Scheduled background jobs (see src/jobs). */
  JOBS_ENABLED: z.stringbool().default(false),

  // ── Database (optional) ───────────────────────────────────────────────────
  DATABASE_URL: optional(z.url()),

  // ── Trading 212 (example integration) ─────────────────────────────────────
  T212_ENV: z.enum(["demo", "live"]).default("demo"),
  T212_API_KEY: optional(z.string().min(1)),
  T212_API_SECRET: optional(z.string().min(1)),
  T212_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
});

function loadEnv() {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    console.error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
    process.exit(1);
  }
  const parsed = result.data;
  return {
    ...parsed,
    DOCS_ENABLED: parsed.DOCS_ENABLED ?? parsed.NODE_ENV !== "production",
  };
}

export const env = loadEnv();
export type Env = typeof env;
