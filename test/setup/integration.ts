import { afterEach, inject, vi } from "vitest";

const { url, anonKey, serviceRoleKey } = inject("supabase");

process.env.NEXT_PUBLIC_SUPABASE_URL = url;
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = anonKey;
process.env.SUPABASE_SERVICE_ROLE_KEY = serviceRoleKey;

vi.mock("next/headers", async () => {
	const { cookieJar } = await import("@/test/integration/request");

	return {
		cookies: async () => cookieJar,
	};
});

vi.mock("next/cache", () => ({
	revalidatePath: vi.fn(),
	revalidateTag: vi.fn(),
}));

vi.mock("@/lib/supabase/server", async () => {
	const { currentClient } = await import("@/test/integration/request");

	return {
		createClient: async () => currentClient(),
	};
});

afterEach(async () => {
	const { resetRequest } = await import("@/test/integration/request");

	resetRequest();
});
