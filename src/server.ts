import { createApp } from "#app.js";
import { env } from "#config/env.js";
import { createContainer } from "#container.js";
import { startJobs } from "#jobs/index.js";
import { logger } from "#utils/logger.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

const container = createContainer(env);
const app = createApp(container);
const jobs = env.JOBS_ENABLED ? startJobs(container, logger) : undefined;

const server = app.listen(env.PORT, (error?: Error) => {
  if (error) {
    logger.fatal({ err: error }, "Failed to start server");
    process.exit(1);
  }
  logger.info(
    {
      port: env.PORT,
      env: env.NODE_ENV,
      database: Boolean(container.db),
      docs: env.DOCS_ENABLED,
      jobs: env.JOBS_ENABLED,
    },
    `Server listening on http://localhost:${env.PORT}`,
  );
});

/**
 * Graceful shutdown: stop scheduling jobs, stop accepting connections, let
 * in-flight requests finish, close the database, then exit. Force-exit if it
 * takes too long (e.g. hung connections).
 */
let shuttingDown = false;
async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Shutting down");

  const forceExit = setTimeout(() => {
    logger.error("Graceful shutdown timed out, forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  try {
    await jobs?.stop();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
      server.closeIdleConnections();
    });
    await container.close();
    logger.info("Shutdown complete");
    process.exit(0);
  } catch (err) {
    logger.error({ err }, "Error during shutdown");
    process.exit(1);
  }
}

process.on("SIGINT", (signal) => void shutdown(signal));
process.on("SIGTERM", (signal) => void shutdown(signal));

// A crash we didn't anticipate leaves the process in an unknown state:
// log it and exit so the process manager (Docker, PM2, k8s) restarts us.
process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "Unhandled promise rejection");
  process.exit(1);
});
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception");
  process.exit(1);
});
