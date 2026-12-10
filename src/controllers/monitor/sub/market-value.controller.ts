import type { Request, Response } from "express";
import { sendSuccess } from "#utils/response.js";
import type { MarketValueService } from "./services/market-value.service.js";

interface Deps {
  marketValueService: MarketValueService;
}

/**
 * HTTP layer only: read the request, call the service, shape the response.
 * Express 5 forwards rejected promises to the error handler, so no try/catch.
 */
export default function marketValueController({ marketValueService }: Deps) {
  async function getMarketValue(_req: Request, res: Response) {
    const data = await marketValueService.getMarketValue();
    sendSuccess(res, data);
  }

  return {
    getMarketValue,
  };
}
