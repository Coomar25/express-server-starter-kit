import { describe, expect, it } from "vitest";
import type { T212Position } from "#integrations/trading212/trading212.types.js";
import positionsService from "./positions.service.js";

function position(ticker: string, quantity: number, currentPrice: number, ppl: number) {
  return {
    ticker,
    quantity,
    currentPrice,
    ppl,
    averagePrice: currentPrice,
    fxPpl: null,
    initialFillDate: "2026-01-01T00:00:00.000Z",
    frontend: "API",
    maxBuy: 0,
    maxSell: 0,
    pieQuantity: 0,
  } satisfies T212Position;
}

const service = positionsService({
  t212: {
    getOpenPositions: async () => [
      position("AAPL_US_EQ", 10, 200, 50), // value 2000
      position("MSFT_US_EQ", 2, 400, 120), // value 800
      position("VUSA_EQ", 100, 90, -30), // value 9000
    ],
  },
});

describe("positionsService.getPositions", () => {
  it("sorts by value (descending) and paginates", async () => {
    const result = await service.getPositions({ page: 1, limit: 2, sort: "value" });

    expect(result.items.map((p) => p.ticker)).toEqual(["VUSA_EQ", "AAPL_US_EQ"]);
    expect(result.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });

  it("returns the next page", async () => {
    const result = await service.getPositions({ page: 2, limit: 2, sort: "value" });
    expect(result.items.map((p) => p.ticker)).toEqual(["MSFT_US_EQ"]);
  });

  it("filters by ticker, case-insensitively", async () => {
    const result = await service.getPositions({
      page: 1,
      limit: 20,
      sort: "ticker",
      ticker: "msft",
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ ticker: "MSFT_US_EQ", value: 800 });
  });

  it("sorts by P/L", async () => {
    const result = await service.getPositions({ page: 1, limit: 20, sort: "pnl" });
    expect(result.items.map((p) => p.unrealisedPnl)).toEqual([120, 50, -30]);
  });
});
