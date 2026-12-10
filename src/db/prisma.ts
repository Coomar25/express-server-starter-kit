import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "#generated/prisma/client.js";

/**
 * Creates the Prisma client (PostgreSQL via the pg driver adapter).
 * Only created when DATABASE_URL is set — see container.ts.
 * Define models in prisma/schema.prisma, then run `npm run db:migrate`.
 */
export function createPrismaClient(connectionString: string) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export type Db = ReturnType<typeof createPrismaClient>;
