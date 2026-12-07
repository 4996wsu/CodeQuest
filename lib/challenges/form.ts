import * as v from "valibot";
import {
	CreateChallengeSchema,
	type TestCaseInput,
	TestCasesSchema,
} from "@/lib/challenges/schemas";
import { parseFields } from "@/lib/validation";

export interface ChallengeFormState {
	error?: string;
	fieldErrors?: Partial<
		Record<
			"title" | "description" | "points" | "longitude" | "latitude" | "radius" | "testCases",
			string
		>
	>;
	values?: { title: string; description: string; points: string };
}

function parseJson(raw: FormDataEntryValue | null): unknown {
	try {
		return JSON.parse(raw?.toString() ?? "[]");
	} catch {
		return null;
	}
}

// Shared by creating and editing a challenge
export function readChallengeForm(formData: FormData) {
	const values = {
		title: formData.get("title")?.toString() ?? "",
		description: formData.get("description")?.toString() ?? "",
		points: formData.get("points")?.toString() ?? "",
	};

	const parsed = parseFields(CreateChallengeSchema, {
		...values,
		longitude: formData.get("longitude")?.toString() ?? "",
		latitude: formData.get("latitude")?.toString() ?? "",
		radius: formData.get("radius")?.toString() ?? "",
		hidden: formData.has("hidden"),
	});

	const testCases = v.safeParse(TestCasesSchema, parseJson(formData.get("testCases")));

	if (!parsed.success || !testCases.success) {
		return {
			values,
			fieldErrors: {
				...(parsed.success ? {} : parsed.fieldErrors),
				...(testCases.success ? {} : { testCases: testCases.issues[0].message }),
			},
		};
	}

	return { values, challenge: parsed.output, testCases: testCases.output };
}

export function toTestCaseRows(challengeId: number, testCases: TestCaseInput[]) {
	return testCases.map((tc) => ({
		ChallengeID: challengeId,
		Input: tc.input,
		ExpectedOutput: tc.expectedOutput,
	}));
}
