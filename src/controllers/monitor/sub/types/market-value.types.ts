import { z } from "zod";

/**
 * Response shape of GET /api/v1/monitor/market-value.
 * The zod schema is the single source of truth: the TS type is inferred from
 * it and the same schema documents the endpoint in /docs.
 */
export const marketValueSummarySchema = z
  .object({
    currency: z.string().meta({ example: "GBP" }),
    marketValue: z
      .number()
      .meta({ description: "Value of all open positions (cost basis + unrealised P/L)" }),
    invested: z.number(),
    unrealisedPnl: z.number(),
    cash: z.number().meta({ description: "Uninvested cash" }),
    totalValue: z.number().meta({ description: "Whole account: cash + positions" }),
    asOf: z.iso.datetime(),
  })
  .meta({ id: "MarketValueSummary" });

export type MarketValueSummary = z.infer<typeof marketValueSummarySchema>;
