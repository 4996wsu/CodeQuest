import { test, expect } from "@playwright/test";

test.use({
	storageState: "playwright/.auth/professor.json",
});

test("UT-7: Map Marker Clickable", async ({ page }) => {
	await page.goto("http://localhost:3000/dashboard");

	await page
		.getByRole("link", {
			name: "Create a challenge",
		})
		.click();

	await page
		.getByRole("textbox", {
			name: "What should the challenge be",
		})
		.fill("for loop");

	await page
		.getByRole("button", {
			name: "Generate",
		})
		.click();

	const map = page.getByRole("region", { name: "Map" });

	// Verify the map appears.
	await expect(map).toBeVisible();

	// Click a location on the map.
	await map.click({
		position: {
			x: 291,
			y: 142,
		},
	});

	// Verify a Mapbox marker appears.
	const marker = map.locator(".mapboxgl-marker");

	await expect(marker).toHaveCount(1);
	await expect(marker).toBeVisible();
});
