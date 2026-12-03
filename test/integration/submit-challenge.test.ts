import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { updatePosition } from "@/app/dashboard/classes/[classId]/actions";
import { submitSolution } from "@/app/dashboard/classes/[classId]/challenges/[challengeId]/actions";
import { loadClassPage } from "./pages";
import { actAs } from "./request";
import {
	createChallenge,
	createClass,
	createUser,
	deleteUsers,
	enroll,
	feetNorthOf,
	LOOPS_AND_ARRAYS,
	type TestUser,
} from "./supabase";

const CORRECT = "n = int(input())\nfor i in range(n): print(i * 2)";
const INCORRECT = "n = int(input())\nfor i in range(n): print(i)";

const NEAR_PIN = feetNorthOf(LOOPS_AND_ARRAYS, 20);

let professor: TestUser;
let student: TestUser;
let student2: TestUser;
let classId: number;
let challengeId: number;

beforeAll(async () => {
	professor = await createUser("professor", "Test Instructor");
	student = await createUser("student", "Test Student");
	student2 = await createUser("student", "Test Student 2");

	({ ClassID: classId } = await createClass(professor));
	await enroll(student, classId);
	await enroll(student2, classId);
	challengeId = await createChallenge(classId);
});

afterAll(deleteUsers);

function submitAs(user: TestUser, code: string) {
	actAs(user.client);

	return submitSolution({ challengeId, language: "python", code, position: NEAR_PIN });
}

async function statusOnClassPage(user: TestUser) {
	actAs(user.client);
	await updatePosition(NEAR_PIN);

	const { list } = await loadClassPage(classId);

	return list.challenges.find((c) => c.ChallengeID === challengeId)?.status;
}

describe("IT-9: Student submits a challenge", () => {
	it("step 1: rejects an empty submission", async () => {
		await expect(submitAs(student, "")).resolves.toEqual({ error: "Write some code first." });
	});

	it("step 2: grades the correct solution and awards 10 points", async () => {
		await expect(submitAs(student, CORRECT)).resolves.toMatchObject({
			correct: true,
			points: 10,
		});
	});

	it("step 3: shows the challenge as Solved on the class page", async () => {
		expect(await statusOnClassPage(student)).toBe("solved");
	});

	it("step 4: shows Test Student 2 the first test case's output and marks it Attempted", async () => {
		await expect(submitAs(student2, INCORRECT)).resolves.toMatchObject({
			correct: false,
			result: { output: "0\n1\n2\n" },
		});
		expect(await statusOnClassPage(student2)).toBe("attempted");
	});

	it("step 5: keeps one submission per student, and the instructor sees both", async () => {
		await submitAs(student2, INCORRECT);

		const { data } = await professor.client
			.from("Submission")
			.select("StudentID, Status, Score")
			.eq("ChallengeID", challengeId);

		expect(data).toHaveLength(2);
		expect(data).toEqual(
			expect.arrayContaining([
				{ StudentID: student.id, Status: "correct", Score: 10 },
				{ StudentID: student2.id, Status: "incorrect", Score: 0 },
			]),
		);
	});
});
