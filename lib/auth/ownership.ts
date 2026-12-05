import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function findOwnedClass(supabase: Supabase, professorId: string, classId: number) {
	const { data, error } = await supabase
		.from("Classes")
		.select("ClassName, ProfessorID")
		.eq("ClassID", classId)
		.maybeSingle();

	if (error) console.error(error);

	return data?.ProfessorID === professorId ? data : null;
}

export async function ownsChallenge(
	supabase: Supabase,
	professorId: string,
	classId: number,
	challengeId: number,
) {
	const { data, error } = await supabase
		.from("Challenges")
		.select("Classes(ProfessorID)")
		.eq("ChallengeID", challengeId)
		.eq("ClassID", classId)
		.maybeSingle();

	if (error) console.error(error);

	return data?.Classes.ProfessorID === professorId;
}

export async function findOwnedSubmission(
	supabase: Supabase,
	professorId: string,
	submissionId: number,
) {
	const { data, error } = await supabase
		.from("Submission")
		.select("ChallengeID, Challenges(ClassID, Points, Classes(ProfessorID))")
		.eq("SubmissionID", submissionId)
		.maybeSingle();

	if (error) console.error(error);

	if (data?.Challenges.Classes.ProfessorID !== professorId) {
		return null;
	}

	return {
		challengeId: data.ChallengeID,
		classId: data.Challenges.ClassID,
		points: data.Challenges.Points,
	};
}
