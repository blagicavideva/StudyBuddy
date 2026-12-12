import { defineConfig, devices } from "@playwright/test";
import { loadEnvFile } from "node:process";
loadEnvFile(".env.local");
// The test server and browser run on localhost; use the matching callback host
// even when the developer's QR/tunnel configuration points at another device.
process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3100";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHANNEL },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3100/sl/login",
    reuseExistingServer: !process.env.CI,
    env: { NEXT_PUBLIC_SITE_URL: "http://localhost:3100" },
    timeout: 120000,
  },
});
