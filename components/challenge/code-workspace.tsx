"use client";

import {
	CancelCircleIcon,
	CheckmarkCircle02Icon,
	CommandLineIcon,
	PlayIcon,
	SentIcon,
	SourceCodeIcon,
	SquareLock02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useRef, useState, useTransition } from "react";
import {
	runCode,
	type SubmitSolutionState,
	submitSolution,
} from "@/app/dashboard/classes/[classId]/challenges/[challengeId]/actions";
import { CodeEditor } from "@/components/challenge/code-editor";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader, PanelIcon, PanelSurface } from "@/components/ui/panel";
import { LANGUAGE_IDS, LANGUAGES, type LanguageId } from "@/lib/challenges/languages";
import type { Position } from "@/lib/challenges/location";

type Outcome = SubmitSolutionState & { kind: "run" | "submit" };

// Submissions are checked against where the student is right now
function getCurrentPosition() {
	return new Promise<Position>((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(
			({ coords }) => resolve({ longitude: coords.longitude, latitude: coords.latitude }),
			reject,
			{ enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
		);
	});
}

function submitLabel(solved: boolean, submitting: boolean) {
	if (solved) return "Solved";
	if (submitting) return "Submitting";

	return "Submit";
}

function verdictMessage(correct: boolean, points: number | undefined, problem: string | null) {
	if (!correct && problem) {
		return "Your program didn't finish cleanly, so it wasn't graded as correct.";
	}

	if (!correct) {
		return "Not quite. Your output didn't match what this challenge expects.";
	}

	if (!points) {
		return "Correct!";
	}

	return `Correct! You earned ${points} ${points === 1 ? "point" : "points"}.`;
}

function locationErrorMessage(error: GeolocationPositionError) {
	return error.code === error.PERMISSION_DENIED
		? "Allow location access to submit. Challenges can only be solved on location."
		: "We couldn't find your location. Try again in a moment.";
}

export function CodeWorkspace({
	challengeId,
	initialLanguage,
	initialCode,
	solved,
	exampleInput = "",
}: {
	challengeId: number;
	initialLanguage: LanguageId;
	initialCode: string | null;
	solved: boolean;
	exampleInput?: string;
}) {
	const [language, setLanguage] = useState(initialLanguage);

	// Save drafts for each language so switching back and forth doesn't delete
	// work
	const [drafts, setDrafts] = useState(() => {
		const starters = Object.fromEntries(
			LANGUAGE_IDS.map((id) => [id, LANGUAGES[id].starter]),
		) as Record<LanguageId, string>;

		return initialCode ? { ...starters, [initialLanguage]: initialCode } : starters;
	});

	const [outcome, setOutcome] = useState<Outcome | null>(null);
	const [pendingKind, setPendingKind] = useState<Outcome["kind"] | null>(null);
	const [solvedHere, setSolvedHere] = useState(false);

	const [pending, startTransition] = useTransition();

	const outputRef = useRef<HTMLDivElement>(null);

	const code = drafts[language];

	const isSolved = solved || solvedHere;
	const running = pending && pendingKind === "run";
	const submitting = pending && pendingKind === "submit";
	const locked = isSolved || submitting;

	function run(kind: Outcome["kind"]) {
		setPendingKind(kind);

		startTransition(async () => {
			try {
				if (kind === "run") {
					setOutcome({
						...(await runCode({ language, code, stdin: exampleInput })),
						kind,
					});

					return;
				}

				const state = await submitSolution({
					challengeId,
					language,
					code,
					position: await getCurrentPosition(),
				});

				if (state.correct || state.alreadySolved) setSolvedHere(true);

				setOutcome({ ...state, kind });
			} catch (error) {
				console.error(error);

				setOutcome({
					kind,
					error:
						error instanceof GeolocationPositionError
							? locationErrorMessage(error)
							: "Something went wrong. Check your connection and try again.",
				});
			}
		});
	}

	useEffect(() => {
		if (outcome) {
			outputRef.current?.scrollIntoView({
				behavior: "smooth",
				block: "nearest",
			});
		}
	}, [outcome]);

	return (
		<div className="flex min-w-0 flex-col gap-4">
			<Panel aria-labelledby="solution-heading">
				<PanelHeader>
					<PanelIcon icon={SourceCodeIcon} />

					<h2 className="text-label" id="solution-heading">
						Your solution
					</h2>

					{isSolved && (
						<span className="flex items-center gap-1 text-caption text-muted-foreground">
							<HugeiconsIcon icon={SquareLock02Icon} className="size-3.5" />
							Read-only
						</span>
					)}

					<label className="ml-auto">
						<span className="sr-only">Language</span>

						<select
							className="h-9 rounded-4xl border border-input bg-card pr-8 pl-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 md:text-sm"
							value={language}
							onChange={(e) => setLanguage(e.target.value as LanguageId)}
							disabled={pending || isSolved}
						>
							{LANGUAGE_IDS.map((id) => (
								<option key={id} value={id}>
									{LANGUAGES[id].label}
								</option>
							))}
						</select>
					</label>
				</PanelHeader>

				{/* clip, not hidden, so the editor's sticky symbol bar still sticks */}
				<PanelSurface className="overflow-clip">
					<CodeEditor
						language={language}
						value={code}
						onChange={(value) => setDrafts((d) => ({ ...d, [language]: value }))}
						readOnly={locked}
					/>
				</PanelSurface>

				<footer className="flex items-center justify-end gap-2 p-1">
					<Button
						variant="outline"
						size="lg"
						className="flex-1 bg-card sm:flex-none"
						onClick={() => run("run")}
						disabled={pending}
					>
						<HugeiconsIcon icon={PlayIcon} data-icon="inline-start" />
						{running ? "Running" : "Run"}
					</Button>

					<Button
						size="lg"
						className="flex-1 sm:flex-none"
						onClick={() => run("submit")}
						disabled={pending || isSolved}
					>
						<HugeiconsIcon
							icon={isSolved ? CheckmarkCircle02Icon : SentIcon}
							data-icon="inline-start"
						/>
						{submitLabel(isSolved, submitting)}
					</Button>
				</footer>
			</Panel>

			<div ref={outputRef} className="scroll-mt-24" role="status" aria-live="polite">
				{pending && (
					<OutputShell title={submitting ? "Checking your solution" : "Running"}>
						<PanelSurface className="flex flex-col gap-2 p-5" aria-hidden>
							<span className="h-3 w-2/3 animate-pulse rounded-full bg-muted" />
							<span className="h-3 w-1/3 animate-pulse rounded-full bg-muted" />
						</PanelSurface>
					</OutputShell>
				)}

				{!pending && outcome && <OutputPanel outcome={outcome} />}
			</div>
		</div>
	);
}

function OutputPanel({ outcome }: { outcome: Outcome }) {
	const { result, error, kind, correct, points } = outcome;

	return (
		<OutputShell title={result?.failed ? "Compiler output" : "Output"} meta={result?.problem}>
			{kind === "submit" && correct !== undefined && (
				<Verdict tone={correct ? "success" : "error"}>
					{verdictMessage(correct, points, result?.problem ?? null)}
				</Verdict>
			)}

			{error && <Verdict tone="error">{error}</Verdict>}

			{result && (
				<PanelSurface className="overflow-clip">
					<pre className="max-h-96 overflow-auto px-5 py-4 font-mono text-sm leading-6 wrap-break-word whitespace-pre-wrap">
						{result.output || (
							<span className="text-muted-foreground italic">No output</span>
						)}
					</pre>
				</PanelSurface>
			)}
		</OutputShell>
	);
}

function OutputShell({
	title,
	meta,
	children,
}: {
	title: string;
	meta?: string | null;
	children: React.ReactNode;
}) {
	return (
		<Panel>
			<PanelHeader>
				<PanelIcon icon={CommandLineIcon} />

				<h2 className="text-label">{title}</h2>

				{meta && (
					<span className="ml-auto text-caption text-destructive tabular-nums">
						{meta}
					</span>
				)}
			</PanelHeader>

			{children}
		</Panel>
	);
}

function Verdict({ tone, children }: { tone: "success" | "error"; children: React.ReactNode }) {
	return (
		<p
			className={cn(
				"flex items-start gap-2 rounded-(--panel-radius) bg-card px-5 py-3 text-body-sm smooth-shadow-ring-sm",
				tone === "success"
					? "text-wsu-green smooth-ring-wsu-green/35"
					: "text-destructive smooth-ring-destructive/35",
			)}
		>
			<HugeiconsIcon
				icon={tone === "success" ? CheckmarkCircle02Icon : CancelCircleIcon}
				className="mt-0.5 size-4 shrink-0"
			/>
			{children}
		</p>
	);
}
