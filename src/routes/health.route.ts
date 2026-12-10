import { Router } from "express";
import type { Container } from "#container.js";
import healthController from "#controllers/health/health.controller.js";

export default function healthRouter(container: Container): Router {
  const controller = healthController(container);
  const router = Router();

  /**
   * @route  GET /health, GET /health/live
   * @desc   Liveness: the process is up. Used to decide whether to RESTART it.
   */
  router.get("/", controller.getLive);
  router.get("/live", controller.getLive);

  /**
   * @route  GET /health/ready
   * @desc   Readiness: dependencies (database, ...) are reachable. Used to decide
   *         whether to SEND TRAFFIC to this instance. Returns 503 when not ready.
   */
  router.get("/ready", controller.getReady);

  return router;
}
