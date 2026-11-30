import { anonClient, type Client } from "./supabase";

const cookies = new Map<string, { name: string; value: string }>();

export const cookieJar = {
	get(name: string) {
		return cookies.get(name);
	},
	set(name: string, value: string) {
		cookies.set(name, { name, value });
	},
};

let current: Client | null = null;

// Sets who server code sees as signed in
export function actAs(client: Client | null) {
	current = client;
}

export function currentClient(): Client {
	return current ?? anonClient();
}

export function resetRequest() {
	cookies.clear();
	current = null;
}

// redirect() and notFound() are tagged with a digest
export function getDigest(error: unknown) {
	return typeof error === "object" && error !== null && "digest" in error
		? String(error.digest)
		: null;
}
