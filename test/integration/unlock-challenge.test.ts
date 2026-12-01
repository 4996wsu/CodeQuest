import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { updatePosition } from "@/app/dashboard/classes/[classId]/actions";
import { findProps, loadChallengePage, loadClassPage } from "./pages";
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

let student: TestUser;
let classId: number;
let challengeId: number;

beforeAll(async () => {
	const professor = await createUser("professor", "Test Instructor");
	student = await createUser("student", "Test Student");

	({ ClassID: classId } = await createClass(professor));
	await enroll(student, classId);
	challengeId = await createChallenge(classId);
});

afterAll(deleteUsers);

beforeEach(() => {
	actAs(student.client);
});

// Map response when the browser reports a new position
function standAt(feet: number) {
	return updatePosition(feetNorthOf(LOOPS_AND_ARRAYS, feet));
}

async function isUnlocked() {
	const { list } = await loadClassPage(classId);

	return list.challenges.some((c) => c.ChallengeID === challengeId);
}

describe("IT-7: Student unlocks a challenge on campus", () => {
	it("step 1: keeps the challenge locked while location is off", async () => {
		const { list } = await loadClassPage(classId);

		expect(list.challenges).toEqual([]);
		expect(list.empty?.description).toBe(
			"Allow location access so challenges show up when you're close to one.",
		);
	});

	it("step 3: unlocks once the student is within 75 ft of the pin", async () => {
		await standAt(100);
		expect(await isUnlocked()).toBe(false);

		await standAt(74);
		expect(await isUnlocked()).toBe(true);
	});

	it("step 4: opens the challenge with only the first test case shown", async () => {
		await standAt(10);

		const page = await loadChallengePage(classId, challengeId);
		const [examples] = findProps(page.found ? page.tree : null, "Examples");

		expect(examples.examples).toEqual([{ Input: "3", ExpectedOutput: "0\n2\n4" }]);
	});

	it("step 5: stays unlocked after a reload while in range", async () => {
		await standAt(10);

		expect(await isUnlocked()).toBe(true);
		expect(await isUnlocked()).toBe(true);
	});
});
