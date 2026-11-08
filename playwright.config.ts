import { defineConfig } from "@playwright/test";
// NOT RUN YET: needs `npx playwright install chromium`, a built app and a seeded database.
export default defineConfig({ testDir: "e2e", timeout: 30000, use: { baseURL: process.env.E2E_URL ?? "http://localhost:3000" }, webServer: process.env.E2E_URL ? undefined : { command: "npm run start", url: "http://localhost:3000/robots.txt", reuseExistingServer: true, timeout: 60000 } });
