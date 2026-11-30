import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { inject } from "vitest";
import type { Role } from "@/lib/auth/roles";
import type { Database } from "@/supabase/database.types";

export type Client = SupabaseClient<Database>;

const { url, anonKey, serviceRoleKey } = inject("supabase");

const options = {
	auth: {
		persistSession: false,
		autoRefreshToken: false,
	},
};

export const admin: Client = createClient<Database>(url, serviceRoleKey, options);

export function anonClient(): Client {
	return createClient<Database>(url, anonKey, options);
}

export interface TestUser {
	id: string;
	client: Client;
}

const created = new Set<string>();

export async function signIn(email: string, password: string): Promise<Client> {
	const client = anonClient();

	const { error } = await client.auth.signInWithPassword({
		email,
		password,
	});

	if (error) throw error;

	return client;
}

export async function createUser(role: Role, name: string): Promise<TestUser> {
	const email = `${role}-${randomUUID().slice(0, 8)}@codequest.test`;
	const password = "Quest!2026";

	const { data, error } = await admin.auth.admin.createUser({
		email,
		password,
		email_confirm: true,
		user_metadata: { name, role },
	});

	if (error) throw error;

	created.add(data.user.id);

	return {
		id: data.user.id,
		client: await signIn(email, password),
	};
}

export async function deleteUsers() {
	await Promise.all([...created].map((id) => admin.auth.admin.deleteUser(id)));

	created.clear();
}
