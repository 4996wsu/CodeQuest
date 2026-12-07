import { test, expect } from "@playwright/test";

test.use({
	storageState: "playwright/.auth/professor.json",
});

test("IT-4: Instructor Creates a Class", async ({ page, context }) => {
	test.setTimeout(300_000);

	const className = "CSC 4996";
	const description = "Class used for testing.";

	await page.goto("http://localhost:3000/dashboard");

	// Click Create a class
	await page
		.getByRole("button", {
			name: "Create a class",
			exact: true,
		})
		.first()
		.click();

	const dialog = page.getByRole("dialog", {
		name: "New class",
	});

	await expect(dialog).toBeVisible();

	const nameInput = dialog.getByRole("textbox", {
		name: "Class name",
	});

	const descriptionInput = dialog.getByRole("textbox", {
		name: "Description",
	});

	const createButton = dialog.getByRole("button", {
		name: "Create class",
		exact: true,
	});

	// Leave the name blank and click "Create class."
	await expect(nameInput).toBeEmpty();
	await createButton.click();

	await expect(dialog).toBeVisible();
	await expect(nameInput).toBeEmpty();

	// Enter the name and description, then create the class.
	await nameInput.fill(className);
	await descriptionInput.fill(description);
	await createButton.click();

	await expect(dialog).not.toBeVisible();

	const classLink = page.getByRole("link", {
		name: className,
		exact: true,
	});

	await expect(classLink).toBeVisible();

	// Open the new class.
	await classLink.click();

	const joinCode = page.locator("code");
	await expect(joinCode).toBeVisible();

	const displayedCode = (await joinCode.innerText()).trim();
	expect(displayedCode).not.toBe("");

	const origin = new URL(page.url()).origin;

	// Allow clipboard writing before clicking Copy.
	await context.clearPermissions();
	await context.grantPermissions(["clipboard-write"], {
		origin,
	});

	await page.bringToFront();

	// Click the actual Copy button.
	await page
		.getByRole("button", {
			name: "Copy join code",
			exact: true,
		})
		.click();

	// Verify that the application reports a successful copy.
	await expect(
		page.getByRole("button", {
			name: "Copied",
			exact: true,
		}),
	).toBeVisible();

	// Switch to clipboard-read permission.
	await context.clearPermissions();
	await context.grantPermissions(["clipboard-read"], {
		origin,
	});

	// Verify the actual clipboard content.
	await expect
		.poll(() => page.evaluate(() => navigator.clipboard.readText()))
		.toBe(displayedCode);

	// Record the join code for IT-5.
	console.log(`IT-5 Join Code: ${displayedCode}`);

	// Refresh the page.
	await page.reload();

	// Verify that the join code remains unchanged.
	await expect(page.locator("code")).toHaveText(displayedCode);
});
