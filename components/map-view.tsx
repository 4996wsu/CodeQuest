"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Position } from "@/lib/challenges/location";
import {
	createMap,
	resizeWithContainer,
	addChallengeMarker,
	showChallengeLink,
	showChallengeRadius,
	showLockedChallenge,
	showStudentLocation,
	selectChallengeLocation,
} from "@/lib/mapbox";

export interface MapChallenge {
	id: number;
	title: string;
	longitude: number;
	latitude: number;
	radius: number;
	// Null while the challenge is still locked
	href: string | null;
}

type MapViewProps =
	| {
			mode: "professor";
			radius: number;
			// Where the pin starts when editing an existing challenge
			initialPin?: Position;
			onLocationSelect: (position: Position) => void;
	  }
	| {
			mode: "student";
			challenges: MapChallenge[];
			onPositionChange: (position: Position) => void;
			onLocationError: (error: GeolocationPositionError) => void;
	  };

export default function MapView(props: MapViewProps) {
	const { mode } = props;
	const professor = props.mode === "professor" ? props : null;
	const student = props.mode === "student" ? props : null;
	const radius = professor?.radius;

	const containerRef = useRef<HTMLDivElement>(null);

	// Set once the style loads
	const [map, setMap] = useState<mapboxgl.Map | null>(null);
	const [pin, setPin] = useState<Position | null>(professor?.initialPin ?? null);

	// Only redraw markers when the challenges actually change or unlock
	const challengesKey = (student?.challenges ?? [])
		.map((c) => `${c.id}:${c.longitude},${c.latitude}:${c.radius}:${c.title}:${c.href}`)
		.join("|");

	const centerOnInitialPin = useEffectEvent((map: mapboxgl.Map) => {
		const initialPin = professor?.initialPin;

		if (initialPin) {
			map.setCenter([initialPin.longitude, initialPin.latitude]);
		}
	});

	const selectLocation = useEffectEvent((position: Position) => {
		setPin(position);
		professor?.onLocationSelect(position);
	});

	const changePosition = useEffectEvent((position: Position) => {
		student?.onPositionChange(position);
	});

	const reportLocationError = useEffectEvent((error: GeolocationPositionError) => {
		student?.onLocationError(error);
	});

	const drawChallengeMarkers = useEffectEvent((map: mapboxgl.Map) =>
		(student?.challenges ?? []).map((challenge) => {
			const marker = addChallengeMarker(map, challenge.longitude, challenge.latitude);

			if (challenge.href) {
				showChallengeLink(marker, challenge.title, challenge.href);
			} else {
				showLockedChallenge(marker, challenge.title, challenge.radius);
			}

			return marker;
		}),
	);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		const accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

		if (!accessToken) {
			console.error("Mapbox access token is missing");
			return;
		}

		const map = createMap(container, accessToken);
		const stopResizing = resizeWithContainer(map, container);

		let removeClickListener: (() => void) | undefined;

		if (mode === "student") {
			const geolocate = showStudentLocation(map);
			let centered = false;

			geolocate.on("geolocate", (event) => {
				const { longitude, latitude } = event.coords;

				// Center on the student once, then let them pan freely
				if (!centered) {
					centered = true;
					map.easeTo({ center: [longitude, latitude] });
				}

				changePosition({ longitude, latitude });
			});

			geolocate.on("error", (error) => reportLocationError(error));

			// Start tracking right away instead of waiting for the button
			map.on("load", () => geolocate.trigger());
		} else {
			centerOnInitialPin(map);

			removeClickListener = selectChallengeLocation(map, (longitude, latitude) =>
				selectLocation({ longitude, latitude }),
			);
		}

		map.on("load", () => setMap(map));

		return () => {
			removeClickListener?.();
			stopResizing();
			map.remove();
			setMap(null);
		};
	}, [mode]);

	useEffect(() => {
		if (!map || radius === undefined || !pin) return;

		const marker = addChallengeMarker(map, pin.longitude, pin.latitude);

		showChallengeRadius(map, pin.longitude, pin.latitude, radius);

		return () => void marker.remove();
	}, [map, pin, radius]);

	useEffect(() => {
		if (!map || mode !== "student") return;

		const markers = drawChallengeMarkers(map);

		return () => markers.forEach((marker) => marker.remove());
	}, [map, mode, challengesKey]);

	return <div ref={containerRef} className="size-full" />;
}
