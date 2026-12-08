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
      // Exhaustive unit-test scope: every module with logic worth gating at
      // 100%. Type-only modules, barrel files, static data (logos, icons,
      // critical CSS) and framework plumbing (entry.server, routes.ts,
      // MainLayout) carry no testable branches and are deliberately excluded;
      // presentational components are covered by Playwright e2e.
      // Note: app/databases/schema.ts is coverage-gated here but excluded from
      // Stryker mutation (see stryker.config.json): it is all static table
      // declarations, whose mutants the vitest runner cannot apply reliably.
      include: [
        "app/utils/**/*.ts",
        "app/hooks/**/*.ts",
        "app/hooks/useFormSubmitFeedback.tsx",
        "app/services/*.server.ts",
        "app/store/**/*.ts",
        "app/i18n/index.ts",
        "app/i18n/language.ts",
        "app/i18n/server.ts",
        "app/constants.ts",
        "app/constants.server.ts",
        "app/cookies.server.ts",
        "app/csp.server.ts",
        "app/classes/SQLite.server.ts",
        "app/databases/config.server.ts",
        "app/databases/migrationVersion.server.ts",
        "app/databases/schema.ts",
        "app/routes/article/functions/*.ts",
        "app/routes/blog/functions/*.ts",
        "app/routes/careers/functions/*.ts",
        "app/routes/contact/actions/*.ts",
        "app/routes/careers/actions/*.ts",
        "app/components/ImagesLoadMonitor/index.tsx",
        "app/components/LoadingScreen/index.tsx",
      ],
      exclude: ["**/*.test.ts", "**/*.test.tsx"],
      thresholds: {
        perFile: true,
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});
