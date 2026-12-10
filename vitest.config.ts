import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Resolve "#..." subpath imports to src/ (see "imports" in package.json)
    conditions: ["development"],
  },
  ssr: {
    resolve: { conditions: ["development"] },
  },
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      JWT_SECRET: "test-secret-that-is-at-least-32-characters-long",
      DATABASE_URL: "",
      JOBS_ENABLED: "false",
    },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/generated/**", "src/server.ts", "src/types/**"],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
        statements: 70,
      },
    },
  },
});
