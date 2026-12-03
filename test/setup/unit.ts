import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";

afterEach(async () => {
	// Only cleanup tests that load the DOM
	if (typeof document !== "undefined") {
		const { cleanup } = await import("@testing-library/react");

		cleanup();
	}

	vi.clearAllMocks();
});
