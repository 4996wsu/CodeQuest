//UT-1 Testing the supabase connection
//11.23 - Haniah Ahmed

import { describe, it, expect } from "vitest";
import { makeClient } from "./helpers/supabase";

describe("UT-1 Supabase Connection Works", () => {
	it("signing in and reading student profile", async () => {
		const supabase = makeClient();

		//logging in as the test student
		const { data: auth, error: signInError } = await supabase.auth.signInWithPassword({
			email: "UT1haniahTest@gmail.com",
			password: "UT1@haniahTest",
		});

		//if sign in fails, show Supabase's reason instead of crashing later
		expect(signInError).toBeNull();

		//asking the databaase for that student's row
		const { data } = await supabase
			.from("Profile")
			.select("Role")
			.eq("ID", auth.user!.id)
			.single();

		expect(data?.Role).toBe("student");
	});
});
