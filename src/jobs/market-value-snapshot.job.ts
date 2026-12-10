import type { Container } from "#container.js";
import type { JobDefinition } from "./index.js";

/** Example job: logs a portfolio market-value snapshot every 15 minutes. */
export default function marketValueSnapshotJob({
  marketValueService,
}: Pick<Container, "marketValueService">): JobDefinition {
  return {
    name: "market-value-snapshot",
    schedule: "*/15 * * * *",
    async run(log) {
      const snapshot = await marketValueService.getMarketValue();
      log.info({ snapshot }, "Market value snapshot");
    },
  };
}
