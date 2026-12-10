import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "#config/env.js";
import {
  ForbiddenError,
  ServiceUnavailableError,
  UnauthorizedError,
} from "#errors/app-error.js";
import type { AuthUser } from "#types/auth.js";

/**
 * Requires a valid `Authorization: Bearer <jwt>` header and puts the decoded
 * user on `req.user`. Tokens must be HS256-signed with JWT_SECRET and carry the
 * user id in `sub`. Generate one locally with `npm run token:dev`.
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!env.JWT_SECRET) {
    throw new ServiceUnavailableError(
      "Authentication is not configured (set JWT_SECRET)",
    );
  }

  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) {
    throw new UnauthorizedError("Missing bearer token");
  }

  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }

  if (typeof payload === "string" || !payload.sub) {
    throw new UnauthorizedError("Invalid token payload");
  }

  req.user = {
    id: payload.sub,
    roles: Array.isArray(payload.roles) ? payload.roles.map(String) : [],
  };
  next();
};

/** Use after requireAuth: allows the request only if the user has one of the roles. */
export function requireRole(...roles: string[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new UnauthorizedError();
    if (!roles.some((role) => req.user?.roles.includes(role))) {
      throw new ForbiddenError();
    }
    next();
  };
}

/** Sign a token (used by tests and the dev-token script). */
export function signToken(
  user: AuthUser,
  secret: string,
  expiresIn = env.JWT_EXPIRES_IN,
) {
  return jwt.sign({ roles: user.roles }, secret, {
    subject: user.id,
    algorithm: "HS256",
    expiresIn: expiresIn as jwt.SignOptions["expiresIn"],
  });
}
