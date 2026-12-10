import type { T212Position } from "#integrations/trading212/trading212.types.js";
import type { Trading212Client } from "#integrations/trading212/trading212.client.js";
import { paginateArray, type Paginated } from "#utils/pagination.js";
import type { Position, PositionsInput } from "../types/positions.types.js";

interface Deps {
  t212: Pick<Trading212Client, "getOpenPositions">;
}

const SORTERS: Record<PositionsInput["sort"], (a: Position, b: Position) => number> = {
  value: (a, b) => b.value - a.value,
  pnl: (a, b) => b.unrealisedPnl - a.unrealisedPnl,
  ticker: (a, b) => a.ticker.localeCompare(b.ticker),
};

function toPosition(p: T212Position): Position {
  return {
    ticker: p.ticker,
    quantity: p.quantity,
    averagePrice: p.averagePrice,
    currentPrice: p.currentPrice,
    value: Math.round(p.quantity * p.currentPrice * 100) / 100,
    unrealisedPnl: p.ppl,
    openedAt: p.initialFillDate,
  };
}

/** Business logic for the positions controller. Knows nothing about HTTP. */
export default function positionsService({ t212 }: Deps) {
  async function getPositions(input: PositionsInput): Promise<Paginated<Position>> {
    const ticker = input.ticker?.toUpperCase();
    const positions = (await t212.getOpenPositions())
      .map(toPosition)
      .filter((p) => !ticker || p.ticker.toUpperCase().includes(ticker))
      .sort(SORTERS[input.sort]);

    // Trading 212 returns all positions at once, so we paginate in memory.
    return paginateArray(positions, input);
  }

  return { getPositions };
}

export type PositionsService = ReturnType<typeof positionsService>;
