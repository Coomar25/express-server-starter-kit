import { describe, expect, it } from "vitest";
import marketValueService from "./market-value.service.js";

describe("marketValueService.getMarketValue", () => {
  it("combines account info and cash into a market value summary", async () => {
    const service = marketValueService({
      t212: {
        getAccountInfo: async () => ({ id: 1, currencyCode: "GBP" }),
        getAccountCash: async () => ({
          free: 250,
          total: 1350.555,
          ppl: 100.333,
          result: 0,
          invested: 1000.222,
          pieCash: 0,
          blocked: null,
        }),
      },
      now: () => new Date("2026-01-01T00:00:00.000Z"),
    });

    await expect(service.getMarketValue()).resolves.toEqual({
      currency: "GBP",
      marketValue: 1100.56,
      invested: 1000.222,
      unrealisedPnl: 100.333,
      cash: 250,
      totalValue: 1350.555,
      asOf: "2026-01-01T00:00:00.000Z",
    });
  });
});
