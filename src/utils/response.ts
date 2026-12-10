import type { Response } from "express";
import { z } from "zod";
import type { Paginated } from "./pagination.js";
import { paginationMetaSchema } from "./pagination.js";

/**
 * Every successful response has the same shape:
 *   { data: ... }                       single resource
 *   { data: [...], meta: { page, ... } } paginated list
 * Errors use { error: { code, message, details?, requestId } } (see error-handler).
 */
export function sendSuccess<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ data });
}

export function sendCreated<T>(res: Response, data: T): void {
  sendSuccess(res, data, 201);
}

export function sendPaginated<T>(res: Response, { items, meta }: Paginated<T>): void {
  res.status(200).json({ data: items, meta });
}

export function sendNoContent(res: Response): void {
  res.status(204).end();
}

// ── Schemas for the API docs ────────────────────────────────────────────────

export const successSchema = <T extends z.ZodType>(data: T) => z.object({ data });

export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({ data: z.array(item), meta: paginationMetaSchema });

export const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string(),
  }),
});
