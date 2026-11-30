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

export async function createClass(professor: TestUser) {
	const { data, error } = await admin
		.from("Classes")
		.insert({
			ProfessorID: professor.id,
			ClassName: "CSC 4996",
			Description: "Integration test class",
			ClassCode: randomUUID().replaceAll("-", "").slice(0, 10),
		})
		.select("ClassID")
		.single();

	if (error) throw error;

	return data;
}

export async function enroll(student: TestUser, classId: number) {
	const { error } = await admin
		.from("Enrollment")
		.insert({ StudentID: student.id, ClassID: classId });

	if (error) throw error;
}

// Loops & Arrays challenge used for IT-6 thru IT-10
export const LOOPS_AND_ARRAYS = {
	latitude: 42.3594,
	longitude: -83.0717,
	radius: 75,
};

export async function createChallenge(classId: number) {
	const { data: challengeId, error } = await admin.rpc("create_challenge", {
		class_id: classId,
		title: "Loops & Arrays",
		description: "Read n and print the first n even numbers, one per line.",
		solution: "",
		points: 10,
		long: LOOPS_AND_ARRAYS.longitude,
		lat: LOOPS_AND_ARRAYS.latitude,
		radius: LOOPS_AND_ARRAYS.radius,
	});

	if (error) throw error;

	const { error: testCaseError } = await admin.from("TestCase").insert([
		{ ChallengeID: challengeId, Input: "3", ExpectedOutput: "0\n2\n4" },
		{ ChallengeID: challengeId, Input: "5", ExpectedOutput: "0\n2\n4\n6\n8" },
	]);

	if (testCaseError) throw testCaseError;

	return challengeId;
}

export function feetNorthOf(pin: typeof LOOPS_AND_ARRAYS, feet: number) {
	return {
		latitude: pin.latitude + feet / 364_813,
		longitude: pin.longitude,
	};
}
