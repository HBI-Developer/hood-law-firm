import { defineConfig } from "vitest/config";

// Standalone on purpose: the React Router plugin in vite.config.ts expects a
// full app build and must not run under the test runner.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    restoreMocks: true,
    unstubEnvs: true,
    include: ["app/**/*.test.{ts,tsx}"],
    exclude: ["tests/**", "node_modules/**", "build/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
    },
  },
});
