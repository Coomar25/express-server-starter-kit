import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import type { z } from "zod";
import { errorSchema } from "#utils/response.js";

/** `content` block for a JSON request/response body. */
export const jsonContent = (schema: z.ZodType) => ({
  "application/json": { schema },
});

/** Error responses every endpoint can return. Spread into `responses`. */
export const errorResponses = {
  400: { description: "Validation error", content: jsonContent(errorSchema) },
  404: { description: "Not found", content: jsonContent(errorSchema) },
  429: { description: "Rate limit exceeded", content: jsonContent(errorSchema) },
  500: { description: "Internal server error", content: jsonContent(errorSchema) },
};

/** Extra error responses for endpoints behind requireAuth. */
export const authErrorResponses = {
  401: { description: "Missing or invalid token", content: jsonContent(errorSchema) },
  403: { description: "Insufficient permissions", content: jsonContent(errorSchema) },
};

/**
 * Collects API documentation. Each route file registers its own endpoints
 * next to the route definition (see routes/monitor.route.ts), using the same
 * zod schemas that validate requests, so docs and code can't drift apart.
 */
export const registry = new OpenAPIRegistry();

export const bearerAuth = registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

let cachedDocument: ReturnType<OpenApiGeneratorV31["generateDocument"]> | undefined;

export function getOpenApiDocument() {
  cachedDocument ??= new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: {
      title: "Express Server Starter Kit API",
      version: "1.0.0",
      description:
        "Successful responses are `{ data }` (or `{ data, meta }` for lists). " +
        "Errors are `{ error: { code, message, details?, requestId } }`.",
    },
    servers: [{ url: "/" }],
  });
  return cachedDocument;
}
