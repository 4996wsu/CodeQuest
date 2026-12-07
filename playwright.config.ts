//11.25 - Haniah Ahmed - setting up the playwright sonfiguration
import { defineConfig, devices } from "@playwright/test";
import { readLocalSupabase } from "./test/setup/local-supabase";

const TEST_PORT = 3100;
const baseURL = `http://localhost:${TEST_PORT}`;

const supabase = readLocalSupabase();

const env = {
	NEXT_PUBLIC_SUPABASE_URL: supabase.url,
	NEXT_PUBLIC_SUPABASE_ANON_KEY: supabase.anonKey,
	SUPABASE_SERVICE_ROLE_KEY: supabase.serviceRoleKey,
	NEXT_PUBLIC_BASE_URL: baseURL,
	NEXT_DIST_DIR: ".next-e2e",
};

Object.assign(process.env, env);

export default defineConfig({
	testDir: "./e2e",
	workers: 1,
	use: {
		baseURL,
		actionTimeout: 15_000,
	},
	projects: [
		{
			name: "setup",
			testMatch: /.*\.setup\.ts/,
		},
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
			dependencies: ["setup"],
		},
	],
	webServer: {
		command: `pnpm dev --port ${TEST_PORT}`,
		url: baseURL,
		env,
		reuseExistingServer: true,
		timeout: 120_000,
	},
});
