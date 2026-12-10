import type { Request, Response } from "express";
import type { Container } from "#container.js";

type CheckResult = "ok" | "error" | "skipped";

const CHECK_TIMEOUT_MS = 2_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms).unref(),
    ),
  ]);
}

export default function healthController({ db }: Pick<Container, "db">) {
  function getLive(_req: Request, res: Response) {
    res.status(200).json({
      status: "ok",
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  }

  async function getReady(req: Request, res: Response) {
    const checks: Record<string, CheckResult> = {};

    if (db) {
      try {
        await withTimeout(db.$queryRaw`SELECT 1`, CHECK_TIMEOUT_MS);
        checks.database = "ok";
      } catch (err) {
        req.log.warn({ err }, "Readiness check failed: database");
        checks.database = "error";
      }
    } else {
      checks.database = "skipped";
    }
    // Add more checks here (cache, message broker, ...)

    const ready = Object.values(checks).every((result) => result !== "error");
    res.status(ready ? 200 : 503).json({
      status: ready ? "ready" : "not_ready",
      checks,
      timestamp: new Date().toISOString(),
    });
  }

  return { getLive, getReady };
}
