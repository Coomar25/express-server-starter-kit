import type { Env } from "#config/env.js";
import { createPrismaClient } from "#db/prisma.js";
import { createTrading212Client } from "#integrations/trading212/trading212.client.js";
import marketValueService from "#controllers/monitor/sub/services/market-value.service.js";
import positionsService from "#controllers/monitor/sub/services/positions.service.js";
// @gen:imports — new service imports are added above this line by `npm run gen:controller`

/**
 * Composition root: the ONE place where concrete dependencies are created and
 * wired together. Controllers receive this object; tests override parts of it
 * with fakes (see src/test/test-container.ts).
 */
export function createContainer(env: Env) {
  // Optional: the database is only created when DATABASE_URL is set.
  const db = env.DATABASE_URL ? createPrismaClient(env.DATABASE_URL) : undefined;

  const t212 = createTrading212Client({
    environment: env.T212_ENV,
    apiKey: env.T212_API_KEY,
    apiSecret: env.T212_API_SECRET,
    timeoutMs: env.T212_TIMEOUT_MS,
  });

  return {
    db,
    marketValueService: marketValueService({ t212 }),
    positionsService: positionsService({ t212 }),
    // @gen:services — new services are added above this line by `npm run gen:controller`

    /** Release resources (DB connections, ...) during graceful shutdown. */
    async close() {
      await db?.$disconnect();
    },
  };
}

export type Container = ReturnType<typeof createContainer>;
