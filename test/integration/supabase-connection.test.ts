import { afterAll, describe, expect, it } from "vitest";
import { createUser, deleteUsers } from "./supabase";

afterAll(deleteUsers);

describe("UT-1: Supabase connection works", () => {
	it("signs in and reads the student's profile", async () => {
		// createUser signs in with the new account's email and password
		const student = await createUser("student", "Test Student");

		const { data, error } = await student.client
			.from("Profile")
			.select("Role")
			.eq("ID", student.id)
			.single();

		expect(error).toBeNull();
		expect(data?.Role).toBe("student");
	});
});
