import type { Trading212Client } from "#integrations/trading212/trading212.client.js";
import type { MarketValueSummary } from "../types/market-value.types.js";

interface Deps {
  t212: Pick<Trading212Client, "getAccountInfo" | "getAccountCash">;
  now?: () => Date;
}

/**
 * Business logic for the market-value controller.
 * Knows nothing about HTTP — it can also be called from a scheduled job or script.
 */
export default function marketValueService({ t212, now = () => new Date() }: Deps) {
  async function getMarketValue(): Promise<MarketValueSummary> {
    const [info, cash] = await Promise.all([
      t212.getAccountInfo(),
      t212.getAccountCash(),
    ]);

    return {
      currency: info.currencyCode,
      // Uses account-currency figures from T212, so FX is already accounted for.
      marketValue: round(cash.invested + cash.ppl),
      invested: cash.invested,
      unrealisedPnl: cash.ppl,
      cash: cash.free,
      totalValue: cash.total,
      asOf: now().toISOString(),
    };
  }

  return { getMarketValue };
}

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export type MarketValueService = ReturnType<typeof marketValueService>;
