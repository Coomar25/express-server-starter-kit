import { z } from "zod";

export const MAX_PAGE_SIZE = 100;

/** Reusable `?page=&limit=` query schema. Extend it in feature validators. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const paginationMetaSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export function buildPaginationMeta(
  { page, limit }: PaginationQuery,
  total: number,
): PaginationMeta {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

/** Paginate an in-memory list (for data sources that don't paginate themselves). */
export function paginateArray<T>(items: T[], query: PaginationQuery): Paginated<T> {
  const start = (query.page - 1) * query.limit;
  return {
    items: items.slice(start, start + query.limit),
    meta: buildPaginationMeta(query, items.length),
  };
}
