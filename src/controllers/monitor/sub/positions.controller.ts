import type { Request, Response } from "express";
import { sendPaginated } from "#utils/response.js";
import { validate } from "#utils/validate.js";
import type { PositionsService } from "./services/positions.service.js";
import { positionsQuerySchema } from "./validators/positions.validator.js";

interface Deps {
  positionsService: PositionsService;
}

/** HTTP layer only: validate input, call the service, send the response. */
export default function positionsController({ positionsService }: Deps) {
  async function getPositions(req: Request, res: Response) {
    const input = validate(positionsQuerySchema, req.query);
    const page = await positionsService.getPositions(input);
    sendPaginated(res, page);
  }

  return { getPositions };
}
