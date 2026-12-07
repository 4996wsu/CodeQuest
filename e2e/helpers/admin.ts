import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/supabase/database.types";

export const admin = createClient<Database>(
	process.env.NEXT_PUBLIC_SUPABASE_URL!,
	process.env.SUPABASE_SERVICE_ROLE_KEY!,
	{
		auth: {
			persistSession: false,
			autoRefreshToken: false,
		},
	},
);

export async function findUserId(email: string) {
	const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });

	if (error) {
		throw error;
	}

	return data.users.find((user) => user.email === email)?.id ?? null;
}
