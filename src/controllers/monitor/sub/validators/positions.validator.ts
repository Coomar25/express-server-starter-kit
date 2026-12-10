import { z } from "zod";
import { paginationQuerySchema } from "#utils/pagination.js";

/** Validates the query of GET /api/v1/monitor/positions. */
export const positionsQuerySchema = paginationQuerySchema.extend({
  ticker: z.string().trim().min(1).optional().meta({
    description: "Filter by ticker (case-insensitive substring)",
    example: "AAPL",
  }),
  sort: z
    .enum(["value", "pnl", "ticker"])
    .default("value")
    .meta({ description: "Sort order (value and pnl are descending)" }),
});
