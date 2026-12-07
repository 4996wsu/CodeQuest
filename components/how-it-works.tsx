import { Code, Cursor02Icon as Cursor, Trophy } from "@hugeicons/core-free-icons";
import { HugeiconsIcon, IconSvgElement } from "@hugeicons/react";

interface Step {
	title: string;
	body: string;
	tagline: string;
	icon: IconSvgElement;
}

const steps: Step[] = [
	{
		title: "Explore the Campus",
		body: "Walk around different parts of campus searching for new challenges",
		tagline: "Geofenced trigger",
		icon: Cursor,
	},
	{
		title: "Hack the Quest",
		body: "Collaborate with teammates or work on your own to solve the challenges. Put your knowledge from classes to use!",
		tagline: "Interactive debugging",
		icon: Code,
	},
	{
		title: "Climb the Leaderboard",
		body: "View your score and compete with classmates to win the ultimate prize!",
		tagline: "Live class standings",
		icon: Trophy,
	},
];

export function HowItWorks() {
	return (
		<section id="how-it-works" className="py-24">
			<div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-5 sm:px-8">
				<hgroup className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center">
					<h2 className="text-title">How It Works</h2>
				</hgroup>

				<ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
					{steps.map((step, i) => (
						<li
							className="step flex flex-col justify-between rounded-3xl bg-card p-8"
							key={i}
						>
							<div className="flex flex-col items-start gap-4">
								<span className="flex size-14 items-center justify-center rounded-2xl bg-wsu-green text-heading text-wsu-gold">
									{(i + 1).toString().padStart(2, "0")}
								</span>

								<h3 className="text-heading">{step.title}</h3>

								<p className="text-body-sm text-pretty text-muted-foreground">
									{step.body}
								</p>
							</div>

							<div className="mt-6 flex items-center gap-2 border-t border-border pt-4 text-wsu-green">
								<HugeiconsIcon className="size-6 shrink-0" icon={step.icon} />

								<span className="text-label">{step.tagline}</span>
							</div>
						</li>
					))}
				</ol>
			</div>
		</section>
	);
}
