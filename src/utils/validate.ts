import type { z } from "zod";
import { ValidationError } from "#errors/app-error.js";

/**
 * Validate and parse request input with a zod schema.
 * Returns fully typed data, or throws a 400 ValidationError listing every
 * invalid field. Call it at the top of a controller:
 *
 *   const query = validate(positionsQuerySchema, req.query);
 */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(
      result.error.issues.map((issue) => ({
        path: issue.path.join(".") || "(root)",
        message: issue.message,
      })),
    );
  }
  return result.data;
}
