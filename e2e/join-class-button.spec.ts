import { test, expect } from "@playwright/test";

test.use({
	storageState: "playwright/.auth/student.json",
});

test("UT-6: Join Class", async ({ page }) => {
	await page.goto("http://localhost:3000/dashboard");

	const javaClass = page.getByRole("link", {
		name: "Java",
		exact: true,
	});

	// Verify the student has not joined Java.
	await expect(javaClass).toHaveCount(0);

	await page
		.getByRole("button", {
			name: "Join a class",
			exact: true,
		})
		.first()
		.click();

	await page
		.getByRole("textbox", {
			name: "Join code",
		})
		.fill("00b064a025");

	await page
		.getByRole("button", {
			name: "Join class",
		})
		.click();

	// Verify Java appears after joining
	await expect(javaClass).toBeVisible();
});
