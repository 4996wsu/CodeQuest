"use server";

import { revalidatePath } from "next/cache";
import * as v from "valibot";
import { type AiGrade, requestAiGrade } from "@/lib/ai/grading";
import { getSessionUser } from "@/lib/auth/session";
import type { LanguageId } from "@/lib/challenges/languages";
import { isWithinUnlockRadius, type Position } from "@/lib/challenges/location";
import {
	GradeSubmissionSchema,
	RunCodeSchema,
	SubmissionFeedbackSchema,
	SubmissionScoreSchema,
	SubmitSolutionSchema,
} from "@/lib/challenges/schemas";
import { type ExecutionResult, execute, executeAll } from "@/lib/piston";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface RunCodeState {
	error?: string;
	result?: ExecutionResult;
}

export interface SubmitSolutionState extends RunCodeState {
	correct?: boolean;
	points?: number;
	// Set when a correct submission already exists, e.g. from another tab
	alreadySolved?: boolean;
}

const RUNNER_DOWN = "The code runner isn't responding. Try again in a moment.";

// Ignore whitespace differences
function normalize(output: string) {
	return output
		.replace(/\r\n?/g, "\n")
		.split("\n")
		.map((line) => line.trimEnd())
		.join("\n")
		.trimEnd();
}

export async function runCode(input: {
	language: LanguageId;
	code: string;
	stdin?: string; //optional input for the code runner
}): Promise<RunCodeState> {
	const user = await getSessionUser();

	if (!user) {
		return { error: "Sign in to run code." };
	}

	const parsed = v.safeParse(RunCodeSchema, input);

	if (!parsed.success) {
		return { error: parsed.issues[0].message };
	}

	const { language, code, stdin } = parsed.output;

	try {
		return { result: await execute(language, code, stdin) };
	} catch (error) {
		console.error(error);

		return { error: RUNNER_DOWN };
	}
}

export async function submitSolution(input: {
	challengeId: number;
	language: LanguageId;
	code: string;
	position: Position;
}): Promise<SubmitSolutionState> {
	const user = await getSessionUser();

	if (user?.role !== "student") {
		return { error: "Only students can submit solutions." };
	}

	const parsed = v.safeParse(SubmitSolutionSchema, input);

	if (!parsed.success) {
		return { error: parsed.issues[0].message };
	}

	const { challengeId, language, code, position } = parsed.output;

	const supabase = await createClient();

	const [challengeResult, solvedResult] = await Promise.all([
		supabase
			.from("Challenges")
			.select("ClassID, Points, Locations(Longitude, Latitude, Radius)")
			.eq("ChallengeID", challengeId)
			.maybeSingle(),
		supabase
			.from("Submission")
			.select("SubmissionID")
			.eq("ChallengeID", challengeId)
			.eq("StudentID", user.id)
			.eq("Status", "correct")
			.limit(1),
	]);

	const challenge = challengeResult.data;

	if (!challenge) {
		if (challengeResult.error) {
			console.error(challengeResult.error);
		}

		return { error: "That challenge doesn't exist." };
	}

	if (solvedResult.data?.length) {
		// This page may have been rendered before the solve so refresh it
		revalidatePath(`/dashboard/classes/${challenge.ClassID}`);
		revalidatePath(`/dashboard/classes/${challenge.ClassID}/challenges/${challengeId}`);

		return { error: "You've already solved this challenge.", alreadySolved: true };
	}

	// Checked against where the student is now, not where they opened the page
	if (!isWithinUnlockRadius(challenge.Locations, position)) {
		return {
			error: "You need to be at the challenge location to submit. Head back and try again.",
		};
	}

	let testCases: {
		Input: string | null;
		ExpectedOutput: string | null;
	}[];

	// The admin client loads the hidden test cases for grading since RLS only
	// allows students to read the first test case
	try {
		const { data, error } = await createAdminClient()
			.from("TestCase")
			.select("Input, ExpectedOutput")
			.eq("ChallengeID", challengeId)
			.order("TestCaseID");

		if (error) throw error;

		testCases = data;
	} catch (error) {
		console.error(error);

		return { error: "Something went wrong checking your solution. Try again in a moment." };
	}

	//nothign to comparee
	if (testCases.length === 0 || testCases.every((tc) => !tc.ExpectedOutput?.trim())) {
		console.error(`Challenge ${challengeId} has nothing to grade against`);

		return { error: "This challenge isn't ready for submissions yet." };
	}

	let runs: ExecutionResult[];

	try {
		runs = await executeAll(
			language,
			code,
			testCases.map((tc) => tc.Input ?? ""),
		);
	} catch (error) {
		console.error(error);

		return { error: RUNNER_DOWN };
	}

	// all test cases need to pass for it to be correct
	const correct = runs.every(
		(run, i) =>
			run.problem === null &&
			normalize(run.stdout) === normalize(testCases[i].ExpectedOutput ?? ""),
	);
	const points = correct ? challenge.Points : 0;

	// only show first test case output
	const result = runs[0];

	let recorded: boolean;

	// Only the service role can execute record_submission, because the caller
	// supplies the student ID and the score
	try {
		const { data, error } = await createAdminClient().rpc("record_submission", {
			p_student_id: user.id,
			p_challenge_id: challengeId,
			p_code: code,
			p_language: language,
			p_output: result.output,
			p_score: points,
			p_status: correct ? "correct" : "incorrect",
		});

		if (error) throw error;

		recorded = data;
	} catch (error) {
		console.error(error);

		return { result, error: "Your code ran, but we couldn't save your submission." };
	}

	revalidatePath(`/dashboard/classes/${challenge.ClassID}`);
	revalidatePath(`/dashboard/classes/${challenge.ClassID}/challenges/${challengeId}`);

	// record_submission returns false when the stored submission is already
	// correct, for example after a correct submission from another tab. The
	// correct row stays, and this attempt is not saved.
	if (!recorded) {
		return {
			result,
			error: "You've already solved this challenge.",
			alreadySolved: true,
		};
	}

	return { result, correct, points };
}

export interface GradeSubmissionState {
	error?: string;
	grade?: AiGrade;
}

export async function gradeSubmission(input: {
	submissionId: number;
}): Promise<GradeSubmissionState> {
	const user = await getSessionUser();

	if (user?.role !== "professor") {
		return { error: "Only professors can grade submissions." };
	}

	const parsed = v.safeParse(GradeSubmissionSchema, input);

	if (!parsed.success) {
		return { error: parsed.issues[0].message };
	}

	const { submissionId } = parsed.output;

	const supabase = await createClient();

	const { data: submission, error } = await supabase
		.from("Submission")
		.select(
			"ChallengeID, Code, Language, Output, Status, Challenges(Title, Description, Points, Classes(ProfessorID), Solutions(Solution))",
		)
		.eq("SubmissionID", submissionId)
		.maybeSingle();

	if (error) console.error(error);

	// RLS may let other professors read the row, so check ownership here too
	if (!submission || submission.Challenges.Classes.ProfessorID !== user.id) {
		return { error: "That submission doesn't exist." };
	}

	if (!submission.Code?.trim()) {
		return { error: "This submission has no code to grade." };
	}

	const { data: testCases, error: testCaseError } = await supabase
		.from("TestCase")
		.select("Input, ExpectedOutput, Score")
		.eq("ChallengeID", submission.ChallengeID);

	// Test cases are optional extra context, so grade without them on failure
	if (testCaseError) console.error(testCaseError);

	const challenge = submission.Challenges;

	try {
		const grade = await requestAiGrade({
			challenge: {
				title: challenge.Title,
				description: challenge.Description,
				points: challenge.Points,
				expectedOutput: challenge.Solutions?.Solution || null,
			},
			testCases: (testCases ?? []).map((t) => ({
				input: t.Input,
				expectedOutput: t.ExpectedOutput,
				points: t.Score,
			})),
			submission: {
				language: submission.Language,
				code: submission.Code,
				output: submission.Output,
				autoStatus: submission.Status,
			},
		});

		return { grade };
	} catch (error) {
		console.error(error);

		return { error: "The AI grader couldn't grade this submission. Try again in a moment." };
	}
}

export interface SaveFeedbackState {
	error?: string;
	success?: boolean;
}

export async function saveSubmissionFeedback(input: {
	submissionId: number;
	feedback: string;
}): Promise<SaveFeedbackState> {
	const user = await getSessionUser();

	if (user?.role !== "professor") {
		return { error: "Only professors can leave feedback." };
	}

	const parsed = v.safeParse(SubmissionFeedbackSchema, input);

	if (!parsed.success) {
		return { error: parsed.issues[0].message };
	}

	const { submissionId, feedback } = parsed.output;

	const supabase = await createClient();

	const { data: submission, error: lookupError } = await supabase
		.from("Submission")
		.select("ChallengeID, Challenges(ClassID, Classes(ProfessorID))")
		.eq("SubmissionID", submissionId)
		.maybeSingle();

	if (lookupError) console.error(lookupError);

	if (!submission || submission.Challenges.Classes.ProfessorID !== user.id) {
		return { error: "That submission doesn't exist." };
	}

	const { error } = await supabase.rpc("set_submission_feedback", {
		submission_id: submissionId,
		feedback,
	});

	if (error) {
		console.error(error);

		return { error: "We couldn't save your feedback. Try again in a moment." };
	}

	const classId = submission.Challenges.ClassID;

	revalidatePath(`/dashboard/classes/${classId}`);
	revalidatePath(`/dashboard/classes/${classId}/challenges/${submission.ChallengeID}`);

	return { success: true };
}

export interface OverrideScoreState {
	error?: string;
	success?: boolean;
}

export async function overrideSubmissionScore(input: {
	submissionId: number;
	score: number;
}): Promise<OverrideScoreState> {
	const user = await getSessionUser();

	if (user?.role !== "professor") {
		return { error: "Only professors can change points." };
	}

	const parsed = v.safeParse(SubmissionScoreSchema, input);

	if (!parsed.success) {
		return { error: parsed.issues[0].message };
	}

	const { submissionId, score } = parsed.output;

	const supabase = await createClient();

	const { data: submission, error: lookupError } = await supabase
		.from("Submission")
		.select("ChallengeID, Challenges(ClassID, Points, Classes(ProfessorID))")
		.eq("SubmissionID", submissionId)
		.maybeSingle();

	if (lookupError) console.error(lookupError);

	if (!submission || submission.Challenges.Classes.ProfessorID !== user.id) {
		return { error: "That submission doesn't exist." };
	}

	const maxPoints = submission.Challenges.Points;

	if (score > maxPoints) {
		return { error: `Points can't be more than ${maxPoints}.` };
	}

	// record_submission overwrites Score when the student submits again after an
	// incorrect attempt, so an override on an incorrect submission lasts only until
	// the next attempt
	const { error } = await supabase
		.from("Submission")
		.update({ Score: score })
		.eq("SubmissionID", submissionId);

	if (error) {
		console.error(error);

		return { error: "We couldn't save the points. Try again in a moment." };
	}

	const classId = submission.Challenges.ClassID;

	revalidatePath(`/dashboard/classes/${classId}`);
	revalidatePath(`/dashboard/classes/${classId}/challenges/${submission.ChallengeID}`);

	return { success: true };
}
