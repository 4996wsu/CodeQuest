"use client";

import {
	Loading03Icon,
	LocationOffline01Icon,
	MapsLocation01Icon,
	Navigation03Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { cn } from "cn";
import dynamic from "next/dynamic";
import { useRef, useState, useTransition } from "react";
import { updatePosition } from "@/app/dashboard/classes/[classId]/actions";
import { ClassSection } from "@/components/class/class-section";
import type { MapChallenge } from "@/components/map-view";
import { distanceInFeet, type Position } from "@/lib/challenges/location";

const MapView = dynamic(() => import("@/components/map-view"), {
	ssr: false,
	loading: () => <div className="size-full animate-pulse bg-muted" />,
});

// Watching location fires constantly so only send updates after the user has
// moved a certain distance or after time has passed
const RESEND_DISTANCE = 30;
const RESEND_INTERVAL = 60 * 1000;

type Status = "locating" | "tracking" | "denied" | "unavailable";

interface StatusInfo {
	icon: IconSvgElement;
	text: string;
	className: string;
}

const STATUS = {
	locating: {
		icon: Loading03Icon,
		text: "Finding you…",
		className: "animate-spin",
	},
	tracking: {
		icon: Navigation03Icon,
		text: "Tracking your location",
		className: "text-wsu-green",
	},
	denied: {
		icon: LocationOffline01Icon,
		text: "Location is off",
		className: "text-destructive",
	},
	unavailable: {
		icon: LocationOffline01Icon,
		text: "Can't find your location",
		className: "text-destructive",
	},
} satisfies Record<Status, StatusInfo>;

export function ChallengeMap({ challenges }: { challenges: MapChallenge[] }) {
	const [status, setStatus] = useState<Status>("locating");
	const [, startTransition] = useTransition();
	const lastSent = useRef<{ position: Position; at: number } | null>(null);

	function handlePosition(position: Position) {
		setStatus("tracking");

		const last = lastSent.current;

		if (
			last &&
			Date.now() - last.at < RESEND_INTERVAL &&
			distanceInFeet(last.position, position) < RESEND_DISTANCE
		) {
			return;
		}

		lastSent.current = { position, at: Date.now() };

		startTransition(async () => {
			try {
				await updatePosition(position);
			} catch (error) {
				console.error(error);
			}
		});
	}

	function handleLocationError(error: GeolocationPositionError) {
		setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable");
	}

	const { icon, text, className } = STATUS[status];

	return (
		<ClassSection
			id="map"
			title="Map"
			icon={MapsLocation01Icon}
			action={
				<span
					aria-live="polite"
					className="flex items-center gap-1.5 text-caption text-muted-foreground"
				>
					<HugeiconsIcon icon={icon} className={cn("size-3.5", className)} />
					{text}
				</span>
			}
		>
			<div className="relative h-80 overflow-hidden rounded-(--panel-inner-radius) sm:h-96">
				<MapView
					mode="student"
					challenges={challenges}
					onPositionChange={handlePosition}
					onLocationError={handleLocationError}
				/>
			</div>

			{status === "denied" && (
				<p className="px-3 pt-3 pb-1 text-body-sm text-muted-foreground">
					Allow location access in your browser to find challenges near you.
				</p>
			)}
		</ClassSection>
	);
}
