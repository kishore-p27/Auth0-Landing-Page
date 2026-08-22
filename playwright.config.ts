import { defineConfig, devices } from "@playwright/test";

/**
 * E2E runs against a production build, not the dev server.
 *
 * The dev overlay injects a <nextjs-portal> element that captures the first
 * Tab stop, which would make keyboard-order assertions test Next.js's
 * scaffolding rather than this application. Building also means the tests
 * exercise the artifact that actually ships.
 *
 * A separate port keeps this from colliding with a dev server on 3000.
 */
const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      // A production build refuses to start on the development secret — that
      // guard is deliberate and is itself worth keeping. Supply a throwaway
      // one for the test run.
      AUTH_SECRET:
        "e2e-only-secret-not-used-anywhere-else-0123456789abcdef",
      AUTH_MODE: "mock",
      APP_BASE_URL: baseURL,
    },
  },
});
