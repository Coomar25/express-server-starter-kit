import { Router } from "express";
import type { Container } from "#container.js";
import monitorController from "#controllers/monitor/monitor.controller.js";
import { marketValueSummarySchema } from "#controllers/monitor/sub/types/market-value.types.js";
import { errorResponses, jsonContent, registry } from "#docs/openapi.js";
import { paginatedSchema, successSchema } from "#utils/response.js";
import { positionSchema } from "#controllers/monitor/sub/types/positions.types.js";
import { positionsQuerySchema } from "#controllers/monitor/sub/validators/positions.validator.js";
// @gen:imports — new schema imports are added above this line

// ── API docs (shown at /docs) ─────────────────────────────────────────────────
registry.registerPath({
  method: "get",
  path: "/api/v1/monitor/market-value",
  tags: ["Monitor"],
  summary: "Current market value of the portfolio, cash and P/L",
  responses: {
    200: {
      description: "OK",
      content: jsonContent(successSchema(marketValueSummarySchema)),
    },
    ...errorResponses,
  },
});
registry.registerPath({
  method: "get",
  path: "/api/v1/monitor/positions",
  tags: ["Monitor"],
  summary: "Open positions (filterable, sortable, paginated)",
  request: { query: positionsQuerySchema },
  responses: {
    200: {
      description: "OK",
      content: jsonContent(paginatedSchema(positionSchema)),
    },
    ...errorResponses,
  },
});
// @gen:docs — new endpoint docs are added above this line

export default function monitorRouter(container: Container): Router {
  const controller = monitorController(container);
  const router = Router();

  router.get("/market-value", controller.getMarketValue);
  router.get("/positions", controller.getPositions);
  // @gen:routes — new routes are added above this line

  return router;
}
