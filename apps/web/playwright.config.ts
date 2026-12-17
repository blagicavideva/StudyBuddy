import { defineConfig, devices } from "@playwright/test";
import { loadEnvFile } from "node:process";
loadEnvFile(".env.local");
// Test the same origin used by the app so confirmation cookies stay in the
// browser that registered. Override this for a running local Wi-Fi prototype.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3100";
const production = process.env.CI === "true" || process.env.PLAYWRIGHT_SERVER_MODE === "production";
process.env.NEXT_PUBLIC_SITE_URL = baseURL;
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHANNEL },
    },
  ],
  webServer: {
    // CI already runs build:web. Test that build instead of lazily compiling
    // API routes and pages during upload/navigation assertions.
    command: `npx next ${production ? "start" : "dev"} --hostname 0.0.0.0 --port ${new URL(baseURL).port || "3100"}`,
    url: `${baseURL}/sl/login`,
    reuseExistingServer: !production,
    env: { NEXT_PUBLIC_SITE_URL: baseURL },
    timeout: 120000,
  },
});
