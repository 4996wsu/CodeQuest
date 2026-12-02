"use client";
import { EyeClosedIcon } from "@hugeicons/core-free-icons";
import { EyeIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useActionState, useState } from "react";
import { signUp } from "@/app/(auth)/actions";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { ROLES, type Role } from "@/lib/auth/roles";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/schemas";

const ROLE_LABELS: Record<Role, string> = {
	student: "Student",
	professor: "Professor",
};

const ROLE_DESCRIPTIONS: Record<Role, string> = {
	student: "Take on quests and turn in problem sets.",
	professor: "Post quests and track how your class is doing.",
};

export function SignUpForm() {
	const [state, action, pending] = useActionState(signUp, {});

	const [password, setPassword] = useState("");
	const [visible, setVisible] = useState(false);

	return (
		<AuthCard
			title="Create your account"
			description="Start hunting down problem sets across campus."
			altPrompt="Already have an account?"
			altLabel="Sign in"
			altHref="/sign-in"
		>
			<form action={action}>
				<FieldGroup>
					{state.error && <FormError>{state.error}</FormError>}

					<Field data-invalid={Boolean(state.fieldErrors?.name) || undefined}>
						<FieldLabel className="text-label" htmlFor="name">
							Name
						</FieldLabel>

						<Input
							className="h-11"
							id="name"
							name="name"
							type="text"
							autoComplete="name"
							placeholder="Ada Lovelace"
							required
							defaultValue={state.values?.name}
							aria-invalid={Boolean(state.fieldErrors?.name) || undefined}
						/>

						<FieldError>{state.fieldErrors?.name}</FieldError>
					</Field>

					<Field data-invalid={Boolean(state.fieldErrors?.email) || undefined}>
						<FieldLabel className="text-label" htmlFor="email">
							Email
						</FieldLabel>

						<Input
							className="h-11"
							id="email"
							name="email"
							type="email"
							autoComplete="email"
							placeholder="you@wayne.edu"
							required
							defaultValue={state.values?.email}
							aria-invalid={Boolean(state.fieldErrors?.email) || undefined}
						/>

						<FieldError>{state.fieldErrors?.email}</FieldError>
					</Field>

					<Field data-invalid={Boolean(state.fieldErrors?.password) || undefined}>
						<FieldLabel className="text-label" htmlFor="password">
							Password
						</FieldLabel>

						<div className="relative">
							<Input
								className="h-11 pr-11"
								id="password"
								name="password"
								type={visible ? "text" : "password"}
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								autoComplete="new-password"
								required
								minLength={MIN_PASSWORD_LENGTH}
								aria-invalid={Boolean(state.fieldErrors?.password) || undefined}
							/>

							<button
								type="button"
								className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
								onClick={() => setVisible(!visible)}
								aria-label={visible ? "Hide password" : "Show password"}
							>
								<HugeiconsIcon icon={visible ? EyeIcon : EyeClosedIcon} size={18} />
							</button>
						</div>

						<FieldDescription className="text-caption">
							At least {MIN_PASSWORD_LENGTH} characters, and contain at least one
							number, one capital, and one special character.
						</FieldDescription>

						<FieldError>{state.fieldErrors?.password}</FieldError>
					</Field>

					<FieldSet data-invalid={Boolean(state.fieldErrors?.role) || undefined}>
						<FieldLegend className="text-label" variant="label">
							I&apos;m a
						</FieldLegend>

						{/* React resets the form after each submit, and Base UI's hidden
						inputs only pick up defaultValue on mount, so remount them */}
						<RadioGroup
							key={state.values?.role}
							name="role"
							defaultValue={state.values?.role ?? "student"}
							required
						>
							{ROLES.map((role) => (
								<FieldLabel
									className="w-full gap-3 rounded-2xl border border-input bg-input/20 p-4 transition-colors has-data-checked:border-primary has-data-checked:bg-primary/5"
									key={role}
								>
									<Radio value={role} className="mt-0.5" />

									<span className="flex flex-col gap-1">
										<span className="text-label">{ROLE_LABELS[role]}</span>

										<span className="text-caption font-normal text-muted-foreground">
											{ROLE_DESCRIPTIONS[role]}
										</span>
									</span>
								</FieldLabel>
							))}
						</RadioGroup>

						<FieldError>{state.fieldErrors?.role}</FieldError>
					</FieldSet>

					<Button type="submit" size="lg" className="w-full" disabled={pending}>
						{pending ? "Creating account…" : "Create account"}
					</Button>
				</FieldGroup>
			</form>
		</AuthCard>
	);
}
