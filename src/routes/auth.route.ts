import { Router } from "express";
import type { Container } from "#container.js";
import authController from "#controllers/auth/auth.controller.js";
import { currentUserSchema } from "#controllers/auth/sub/types/me.types.js";
import {
  authErrorResponses,
  bearerAuth,
  errorResponses,
  jsonContent,
  registry,
} from "#docs/openapi.js";
import { requireAuth } from "#middlewares/auth.js";
import { successSchema } from "#utils/response.js";
// @gen:imports — new schema imports are added above this line

// ── API docs (shown at /docs) ─────────────────────────────────────────────────
registry.registerPath({
  method: "get",
  path: "/api/v1/auth/me",
  tags: ["Auth"],
  summary: "The currently authenticated user (example protected route)",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: "OK", content: jsonContent(successSchema(currentUserSchema)) },
    ...authErrorResponses,
    ...errorResponses,
  },
});
// @gen:docs — new endpoint docs are added above this line

export default function authRouter(container: Container): Router {
  const controller = authController(container);
  const router = Router();

  // Protect a single route by adding requireAuth (and optionally requireRole("admin")).
  // To protect a whole feature: router.use(requireAuth) before its routes.
  router.get("/me", requireAuth, controller.getMe);
  // @gen:routes — new routes are added above this line

  return router;
}
