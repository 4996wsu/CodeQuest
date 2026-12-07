import { test, expect } from "@playwright/test";

test.use({
	storageState: "playwright/.auth/professor.json",
});

test("UT-7: Map Marker Clickable", async ({ page }) => {
	await page.goto("/dashboard");
	await page.locator('a[href^="/dashboard/classes/"]').first().click();

	await page
		.getByRole("link", {
			name: "Create a challenge",
		})
		.click();

	await expect(page).toHaveURL(/\/challenges\/new\/?$/);

	const map = page.getByRole("region", { name: "Map" });

	// Verify the map appears.
	await expect(map).toBeVisible();

	// Click a location on the map.
	await map.click();

	// Verify a Mapbox marker appears. Markers are drawn beside the canvas, not inside it.
	const marker = page.locator(".mapboxgl-marker");

	await expect(marker).toHaveCount(1);
	await expect(marker).toBeVisible();
});
