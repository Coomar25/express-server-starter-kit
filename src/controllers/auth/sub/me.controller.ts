import type { Request, Response } from "express";
import { UnauthorizedError } from "#errors/app-error.js";
import { sendSuccess } from "#utils/response.js";
import type { CurrentUser } from "./types/me.types.js";

/**
 * Example of a protected endpoint: returns the user decoded from the JWT.
 * No service needed — there is no business logic, only request data.
 */
export default function meController() {
  function getMe(req: Request, res: Response) {
    if (!req.user) throw new UnauthorizedError();
    const data: CurrentUser = { id: req.user.id, roles: req.user.roles };
    sendSuccess(res, data);
  }

  return { getMe };
}
