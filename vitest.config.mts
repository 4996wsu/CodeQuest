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
		],
	},
});
