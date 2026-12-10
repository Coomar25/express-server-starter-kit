import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { getOpenApiDocument } from "#docs/openapi.js";

/** Swagger UI at /docs and the raw spec at /docs/openapi.json (DOCS_ENABLED). */
export default function docsRouter(): Router {
  const router = Router();

  router.get("/openapi.json", (_req, res) => {
    res.json(getOpenApiDocument());
  });

  router.use(
    "/",
    swaggerUi.serve,
    swaggerUi.setup(undefined, { swaggerOptions: { url: "/docs/openapi.json" } }),
  );

  return router;
}
