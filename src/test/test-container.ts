import { env } from "#config/env.js";
import { createContainer, type Container } from "#container.js";

/**
 * A real container built from the test env (no database, no API keys), with
 * any part replaced by a fake. Stays in sync with container.ts automatically.
 *
 *   const app = createApp(createTestContainer({ marketValueService: fake }));
 */
export function createTestContainer(overrides: Partial<Container> = {}): Container {
  return { ...createContainer(env), ...overrides };
}
