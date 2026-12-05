"use client";

import { EyeClosedIcon, EyeIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

type PasswordInputProps = Omit<
	React.ComponentProps<typeof Input>,
	"type" | "value" | "defaultValue" | "onChange" | "className"
>;

export function PasswordInput(props: PasswordInputProps) {
	// Controlled since password isn't sent back from the action
	const [password, setPassword] = useState("");
	const [visible, setVisible] = useState(false);

	return (
		<div className="relative">
			<Input
				{...props}
				className="h-11 pr-11"
				type={visible ? "text" : "password"}
				value={password}
				onChange={(e) => setPassword(e.target.value)}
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
	);
}
