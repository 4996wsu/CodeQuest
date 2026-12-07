//11.25 - Haniah Ahmed - setting up the playwright sonfiguration
import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

for (const envFile of [".env.local", ".env"]) {
	if (existsSync(envFile)) {
		process.loadEnvFile(envFile);
	}
}

export default defineConfig({
	testDir: "./e2e",
	workers: 1,
	use: {
		baseURL: "http://localhost:3000",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "pnpm dev",
		url: "http://localhost:3000",
		reuseExistingServer: true,
		timeout: 120_000,
	},
});
