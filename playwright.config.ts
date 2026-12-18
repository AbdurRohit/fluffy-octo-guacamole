import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env", quiet: true });

const PORT = 3100;
const AI_DOWN_PORT = 3101;

// End-to-end tests run against a production build. globalSetup reseeds the
// database first, and globalTeardown reseeds it again afterwards.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 30_000 },
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
  ],
  webServer: [
    {
      command: `npm run build && npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}/login`,
      timeout: 300_000,
      reuseExistingServer: true,
    },
    {
      // Same build, but with a broken Gemini key: proves the app works without AI.
      command: `npx next start -p ${AI_DOWN_PORT}`,
      url: `http://localhost:${AI_DOWN_PORT}/login`,
      timeout: 300_000,
      reuseExistingServer: true,
      env: { GEMINI_API_KEY: "invalid-key-for-tests" },
    },
  ],
});


