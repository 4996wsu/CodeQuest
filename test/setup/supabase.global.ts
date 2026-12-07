import { execFileSync } from "node:child_process";
import type { TestProject } from "vitest/node";

export interface LocalSupabase {
	url: string;
	anonKey: string;
	serviceRoleKey: string;
}

declare module "vitest" {
	interface ProvidedContext {
		supabase: LocalSupabase;
	}
}

export default function setup(project: TestProject) {
	let status: Record<string, string>;

	try {
		const output = execFileSync("pnpm", ["exec", "supabase", "status", "--output", "json"], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		});

		status = JSON.parse(output.slice(output.indexOf("{")));
	} catch {
		throw new Error(
			"Local Supabase isn't running. Start Docker, run `pnpm db:start`, and try again.",
		);
	}

	const url = status.API_URL;
	const anonKey = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
	const serviceRoleKey = status.SERVICE_ROLE_KEY ?? status.SECRET_KEY;

	if (!url || !anonKey || !serviceRoleKey) {
		throw new Error("`supabase status` didn't report an API URL and keys.");
	}

	project.provide("supabase", {
		url,
		anonKey,
		serviceRoleKey,
	});
}
