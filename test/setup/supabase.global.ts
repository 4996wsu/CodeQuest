import type { TestProject } from "vitest/node";
import { type LocalSupabase, readLocalSupabase } from "./local-supabase";

declare module "vitest" {
	interface ProvidedContext {
		supabase: LocalSupabase;
	}
}

export default function setup(project: TestProject) {
	project.provide("supabase", readLocalSupabase());
}
