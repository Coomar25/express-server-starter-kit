import { z } from "zod";
import type { positionsQuerySchema } from "../validators/positions.validator.js";

export type PositionsInput = z.infer<typeof positionsQuerySchema>;

/** One open position, as returned by GET /api/v1/monitor/positions. */
export const positionSchema = z
  .object({
    ticker: z.string().meta({ example: "AAPL_US_EQ" }),
    quantity: z.number(),
    averagePrice: z.number().meta({ description: "In the instrument's currency" }),
    currentPrice: z.number().meta({ description: "In the instrument's currency" }),
    value: z
      .number()
      .meta({ description: "quantity × currentPrice (instrument currency)" }),
    unrealisedPnl: z.number().meta({ description: "In the account currency" }),
    openedAt: z.string(),
  })
  .meta({ id: "Position" });

export type Position = z.infer<typeof positionSchema>;
