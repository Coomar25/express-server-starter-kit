import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "#app.js";
import type { Container } from "#container.js";
import type { Db } from "#db/prisma.js";
import { UpstreamError } from "#errors/app-error.js";
import { signToken } from "#middlewares/auth.js";
import { createTestContainer } from "#test/test-container.js";

const JWT_SECRET = "test-secret-that-is-at-least-32-characters-long"; // see vitest.config.ts

const marketValue = {
  currency: "GBP",
  marketValue: 1100,
  invested: 1000,
  unrealisedPnl: 100,
  cash: 250,
  totalValue: 1350,
  asOf: "2026-01-01T00:00:00.000Z",
};

function buildApp(overrides: Partial<Container> = {}) {
  return createApp(
    createTestContainer({
      marketValueService: { getMarketValue: async () => marketValue },
      positionsService: {
        getPositions: async ({ page, limit }) => ({
          items: [],
          meta: { page, limit, total: 0, totalPages: 0 },
        }),
      },
      ...overrides,
    }),
  );
}

describe("health", () => {
  it("GET /health/live returns ok", async () => {
    const res = await request(buildApp()).get("/health/live");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /health/ready skips the database when none is configured", async () => {
    const res = await request(buildApp()).get("/health/ready");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ready", checks: { database: "skipped" } });
  });

  it("GET /health/ready returns 503 when the database is down", async () => {
    const db = { $queryRaw: () => Promise.reject(new Error("down")) } as unknown as Db;
    const res = await request(buildApp({ db })).get("/health/ready");
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({
      status: "not_ready",
      checks: { database: "error" },
    });
  });
});

describe("responses and errors", () => {
  it("wraps successful responses in { data }", async () => {
    const res = await request(buildApp()).get("/api/v1/monitor/market-value");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: marketValue });
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("maps upstream failures to a 502 with a consistent error shape", async () => {
    const app = buildApp({
      marketValueService: {
        getMarketValue: async () => {
          throw new UpstreamError("Trading 212 rate limit exceeded");
        },
      },
    });
    const res = await request(app).get("/api/v1/monitor/market-value");
    expect(res.status).toBe(502);
    expect(res.body.error).toMatchObject({
      code: "UPSTREAM_ERROR",
      message: "Trading 212 rate limit exceeded",
    });
    expect(res.body.error.requestId).toBe(res.headers["x-request-id"]);
  });

  it("hides internal error details behind a generic 500", async () => {
    const app = buildApp({
      marketValueService: {
        getMarketValue: async () => {
          throw new Error("db password is hunter2");
        },
      },
    });
    const res = await request(app).get("/api/v1/monitor/market-value");
    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe("Internal server error");
  });

  it("returns JSON 404 for unknown routes", async () => {
    const res = await request(buildApp()).get("/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 400 for malformed JSON bodies", async () => {
    const res = await request(buildApp())
      .post("/api/v1/monitor/market-value")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_REQUEST");
  });
});

describe("validation and pagination", () => {
  it("returns paginated lists as { data, meta } with defaults applied", async () => {
    const res = await request(buildApp()).get("/api/v1/monitor/positions");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });

  it("rejects invalid query params with field-level details", async () => {
    const res = await request(buildApp()).get(
      "/api/v1/monitor/positions?page=0&limit=500&sort=nope",
    );
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    const paths = (res.body.error.details as { path: string }[]).map((d) => d.path);
    expect(paths).toEqual(expect.arrayContaining(["page", "limit", "sort"]));
  });
});

describe("auth", () => {
  it("rejects requests without a token", async () => {
    const res = await request(buildApp()).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects an invalid token", async () => {
    const res = await request(buildApp())
      .get("/api/v1/auth/me")
      .set(
        "Authorization",
        `Bearer ${signToken({ id: "x", roles: [] }, "wrong-secret-wrong-secret-wrong-secret")}`,
      );
    expect(res.status).toBe(401);
  });

  it("returns the user for a valid token", async () => {
    const token = signToken({ id: "alice", roles: ["admin"] }, JWT_SECRET);
    const res = await request(buildApp())
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { id: "alice", roles: ["admin"] } });
  });
});

describe("observability and docs", () => {
  it("exposes Prometheus metrics labelled by route pattern", async () => {
    const app = buildApp();
    await request(app).get("/api/v1/monitor/market-value");
    const res = await request(app).get("/metrics");
    expect(res.status).toBe(200);
    expect(res.text).toContain(
      'http_request_duration_seconds_count{method="GET",route="/api/v1/monitor/market-value",status_code="200"}',
    );
  });

  it("serves an OpenAPI document listing every endpoint", async () => {
    const res = await request(buildApp()).get("/docs/openapi.json");
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.paths as object)).toEqual(
      expect.arrayContaining([
        "/api/v1/monitor/market-value",
        "/api/v1/monitor/positions",
        "/api/v1/auth/me",
      ]),
    );
  });
});
