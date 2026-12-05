"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as v from "valibot";
import {
	type GeneratedChallenge,
	GenerationError,
	generateChallenge as requestGeneratedChallenge,
} from "@/lib/ai/challenge";
import { requestTestCaseValidation, type TestCaseValidation } from "@/lib/ai/test-case-validation";
import { findOwnedClass } from "@/lib/auth/ownership";
import { getSessionUser } from "@/lib/auth/session";
import { type ChallengeFormState, readChallengeForm, toTestCaseRows } from "@/lib/challenges/form";
import {
	GenerateChallengeSchema,
	type TestCaseInput,
	ValidateTestCaseSchema,
} from "@/lib/challenges/schemas";
import { createClient } from "@/lib/supabase/server";

export interface GenerateChallengeState {
	error?: string;
	challenge?: GeneratedChallenge;
}

export interface ValidateTestCaseState {
	error?: string;
	validation?: TestCaseValidation;
}

export async function createChallenge(
	_prevState: ChallengeFormState,
	formData: FormData,
): Promise<ChallengeFormState> {
	const form = readChallengeForm(formData);
	const { values } = form;
	const classId = Number(formData.get("classId"));

	const user = await getSessionUser();

	if (user?.role !== "professor") {
		return { values, error: "Only professors can create challenges." };
	}

	if (!Number.isSafeInteger(classId)) {
		return { values, error: "That class doesn't exist." };
	}

	if (!form.challenge) {
		return { values, fieldErrors: form.fieldErrors };
	}

	const supabase = await createClient();

	if (!(await findOwnedClass(supabase, user.id, classId))) {
		return { values, error: "You don't have permission to add challenges to this class." };
	}

	const { title, description, points, longitude, latitude, radius, hidden } = form.challenge;

	const { data: challengeId, error } = await supabase.rpc("create_challenge", {
		class_id: classId,
		title,
		description,
		// Challenges are graded by their test cases, so there's no single output
		solution: "",
		points,
		long: longitude,
		lat: latitude,
		radius,
		hidden,
	});

	if (error || challengeId === null) {
		console.error(error);

		return { values, error: "Something went wrong saving that challenge." };
	}

	const { error: testCaseError } = await supabase
		.from("TestCase")
		.insert(toTestCaseRows(challengeId, form.testCases));

	if (testCaseError) {
		console.error(testCaseError);

		return {
			values,
			error: "The challenge was saved, but its test cases weren't. Edit the challenge to add them again.",
		};
	}

	revalidatePath(`/dashboard/classes/${classId}`);
	redirect(`/dashboard/classes/${classId}`);
}

export async function generateChallenge(input: {
	classId: number;
	request: string;
}): Promise<GenerateChallengeState> {
	const user = await getSessionUser();

	if (user?.role !== "professor") {
		return { error: "Only professors can generate challenges." };
	}

	const parsed = v.safeParse(GenerateChallengeSchema, input);

	if (!parsed.success) {
		return { error: parsed.issues[0].message };
	}

	const { classId, request } = parsed.output;

	const supabase = await createClient();
	const classInfo = await findOwnedClass(supabase, user.id, classId);

	if (!classInfo) {
		return { error: "You don't have permission to add challenges to this class." };
	}

	try {
		return {
			challenge: await requestGeneratedChallenge({ request, className: classInfo.ClassName }),
		};
	} catch (error) {
		console.error(error);

		return {
			error:
				error instanceof GenerationError
					? "The AI couldn't write a challenge with a working solution. Try rewording your request."
					: "The AI couldn't generate a challenge right now. Try again in a moment.",
		};
	}
}

export async function validateTestCase(input: {
	challenge: { title: string; description: string };
	testCase: TestCaseInput;
}): Promise<ValidateTestCaseState> {
	const user = await getSessionUser();

	if (user?.role !== "professor") {
		return { error: "Only professors can check test cases." };
	}

	const parsed = v.safeParse(ValidateTestCaseSchema, input);

	if (!parsed.success) {
		return { error: parsed.issues[0].message };
	}

	try {
		return { validation: await requestTestCaseValidation(parsed.output) };
	} catch (error) {
		console.error(error);

		return { error: "The AI couldn't check this test case right now. Try again in a moment." };
	}
}
