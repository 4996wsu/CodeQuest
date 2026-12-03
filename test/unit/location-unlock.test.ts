import { describe, expect, it, vi } from "vitest";
import { updatePosition } from "@/app/dashboard/classes/[classId]/actions";
import { isWithinUnlockRadius } from "@/lib/challenges/location";
import { getSavedPosition } from "@/lib/challenges/position";

const mocks = vi.hoisted(() => ({
	cookies: new Map<string, { value: string }>(),
	createClient: vi.fn(),
}));

vi.mock("next/headers", () => ({
	cookies: async () => ({
		get: (name: string) => mocks.cookies.get(name),
		set: (name: string, value: string) => mocks.cookies.set(name, { value }),
	}),
}));

vi.mock("@/lib/auth/session", () => ({
	getSessionUser: async () => ({ id: "student-1", role: "student" }),
}));

vi.mock("@/lib/supabase/server", () => ({
	createClient: mocks.createClient,
}));

const PIN = { Longitude: -83.0717, Latitude: 42.3594, Radius: 75 };

function feetNorth(feet: number) {
	return {
		longitude: PIN.Longitude,
		// One degree of latitude is about 364,813 ft
		latitude: PIN.Latitude + feet / 364_813,
	};
}

describe("UT-9: Location unlock", () => {
	it("unlocks within the radius and stays locked outside it", () => {
		expect(isWithinUnlockRadius([PIN], feetNorth(74))).toBe(true);
		expect(isWithinUnlockRadius([PIN], feetNorth(76))).toBe(false);
	});

	it("stays locked when the location is unknown", () => {
		expect(isWithinUnlockRadius([PIN], null)).toBe(false);
	});

	it("keeps the position in a cookie without touching the database", async () => {
		await updatePosition(feetNorth(10));

		await expect(getSavedPosition()).resolves.toEqual(feetNorth(10));
		expect(mocks.createClient).not.toHaveBeenCalled();
	});
});
