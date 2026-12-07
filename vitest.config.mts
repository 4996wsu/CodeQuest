import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [react()],
	resolve: {
		tsconfigPaths: true,
		alias: {
			"server-only": "next/dist/compiled/server-only/empty.js",
		},
	},
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: "unit",
					include: ["test/unit/**/*.test.{ts,tsx}"],
					// Component tests opt into jsdom with @vitest-environment
					environment: "node",
					setupFiles: ["test/setup/unit.ts"],
				},
			},
			{
				extends: true,
				test: {
					name: "integration",
					include: ["test/integration/**/*.test.{ts,tsx}"],
					environment: "node",
					globalSetup: ["test/setup/supabase.global.ts"],
					setupFiles: ["test/setup/integration.ts"],
					testTimeout: 60_000,
					hookTimeout: 60_000,
					fileParallelism: false,
				},
			},
		],
	},
});
