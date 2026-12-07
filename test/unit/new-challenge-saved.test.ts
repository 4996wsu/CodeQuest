import { beforeEach, describe, expect, it, vi } from "vitest";
import { createChallenge } from "@/app/dashboard/classes/[classId]/challenges/new/actions";
import type { SessionUser } from "@/lib/auth/session";

const mocks = vi.hoisted(() => ({
	user: null as SessionUser | null,
	ownerId: "professor-1" as string | null,
	rpc: vi.fn(),
	insertTestCases: vi.fn(),
	redirect: vi.fn((url: string) => {
		throw Object.assign(new Error("NEXT_REDIRECT"), { url });
	}),
	revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
	getSessionUser: async () => mocks.user,
}));

vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({
		from: (table: string) => {
			if (table === "Classes") {
				return {
					select: () => ({
						eq: () => ({
							maybeSingle: async () => ({
								data: mocks.ownerId ? { ProfessorID: mocks.ownerId } : null,
								error: null,
							}),
						}),
					}),
				};
			}

			if (table === "TestCase") {
				return { insert: mocks.insertTestCases };
			}

			throw new Error(`Unexpected table ${table}`);
		},
		rpc: mocks.rpc,
	}),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

function filledForm(overrides: Record<string, string> = {}) {
	const formData = new FormData();

	const fields = {
		classId: "7",
		title: "Loops & Arrays",
		description: "Print the first n even numbers.",
		points: "10",
		longitude: "-83.0717",
		latitude: "42.3594",
		radius: "75",
		testCases: JSON.stringify([{ input: "3", expectedOutput: "0\n2\n4" }]),
		...overrides,
	};

	for (const [key, value] of Object.entries(fields)) {
		formData.set(key, value);
	}

	return formData;
}

beforeEach(() => {
	mocks.user = { id: "professor-1", email: null, name: "Instructor10", role: "professor" };
	mocks.ownerId = "professor-1";
	mocks.rpc.mockResolvedValue({ data: 42, error: null });
	mocks.insertTestCases.mockResolvedValue({ error: null });
});

describe("UT-8: New challenge saved in database", () => {
	it("saves the challenge and its test cases, then returns to the class", async () => {
		await expect(createChallenge({}, filledForm())).rejects.toMatchObject({
			url: "/dashboard/classes/7",
		});

		expect(mocks.rpc).toHaveBeenCalledWith("create_challenge", {
			class_id: 7,
			title: "Loops & Arrays",
			description: "Print the first n even numbers.",
			solution: "",
			points: 10,
			long: -83.0717,
			lat: 42.3594,
			radius: 75,
			hidden: false,
		});

		expect(mocks.insertTestCases).toHaveBeenCalledWith([
			{ ChallengeID: 42, Input: "3", ExpectedOutput: "0\n2\n4" },
		]);
	});

	it("doesn't save a challenge with missing information", async () => {
		const state = await createChallenge({}, filledForm({ title: "" }));

		expect(state.fieldErrors).toMatchObject({ title: "Enter a challenge name." });
		expect(mocks.rpc).not.toHaveBeenCalled();
	});

	it("doesn't save to a class the professor doesn't own", async () => {
		mocks.ownerId = "someone-else";

		const state = await createChallenge({}, filledForm());

		expect(state.error).toBe("You don't have permission to add challenges to this class.");
		expect(mocks.rpc).not.toHaveBeenCalled();
	});
});
