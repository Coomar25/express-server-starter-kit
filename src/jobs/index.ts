import { schedule, type ScheduledTask } from "node-cron";
import type { Container } from "#container.js";
import type { Logger } from "#utils/logger.js";
import marketValueSnapshotJob from "./market-value-snapshot.job.js";

export interface JobDefinition {
  /** Unique, used in logs. */
  name: string;
  /** Cron expression, e.g. "*\/15 * * * *" = every 15 minutes. */
  schedule: string;
  run: (log: Logger) => Promise<void>;
}

/** Register every job here. */
function defineJobs(container: Container): JobDefinition[] {
  return [marketValueSnapshotJob(container)];
}

/**
 * Starts all jobs in-process (enabled with JOBS_ENABLED=true).
 * Each run is logged; a failing run is logged and does not crash the server.
 * Runs never overlap. With several app instances every instance would run
 * the jobs — run them on one instance only, or move to a queue (e.g. BullMQ).
 */
export function startJobs(container: Container, logger: Logger) {
  const tasks: ScheduledTask[] = defineJobs(container).map((job) => {
    const log = logger.child({ job: job.name });
    return schedule(
      job.schedule,
      async () => {
        const startedAt = Date.now();
        try {
          await job.run(log);
          log.info({ durationMs: Date.now() - startedAt }, "Job finished");
        } catch (err) {
          log.error({ err, durationMs: Date.now() - startedAt }, "Job failed");
        }
      },
      { name: job.name, noOverlap: true },
    );
  });

  logger.info({ jobs: tasks.map((task) => task.name) }, "Background jobs started");

  return {
    async stop() {
      for (const task of tasks) await task.stop();
    },
  };
}
