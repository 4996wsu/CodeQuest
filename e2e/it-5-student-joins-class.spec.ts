import { test, expect } from "@playwright/test";

test.use({
	storageState: "playwright/.auth/student.json",
});

test("IT-5: Student Joins a Class", async ({ page, browser, baseURL }) => {
	const studentPage = page;
	const className = "CSC 4996";
	const description = "Class used for testing.";

	// Read the join code IT-4 created from the professor's class page.
	const professor = await browser.newContext({
		baseURL,
		storageState: "playwright/.auth/professor.json",
	});
	const professorPage = await professor.newPage();

	await professorPage.goto("/dashboard");
	await professorPage.getByRole("link", { name: className, exact: true }).click();

	const realCode = (await professorPage.locator("code").innerText()).trim();
	await professor.close();

	expect(realCode).not.toBe("");

	// Change exactly one character to create the invalid test code.
	const lastCharacter = realCode.slice(-1);
	const replacement = lastCharacter === "a" ? "b" : "a";
	const invalidCode = realCode.slice(0, -1) + replacement;

	expect(invalidCode).not.toBe(realCode);

	// Student opens the dashboard.
	await studentPage.goto("/dashboard");

	const studentClassLink = studentPage.getByRole("link", {
		name: className,
		exact: true,
	});

	const openJoinButton = studentPage.getByRole("button", {
		name: "Join a class",
		exact: true,
	});

	const joinDialog = studentPage.getByRole("dialog", {
		name: "Join a class",
		exact: true,
	});

	const codeInput = joinDialog.getByRole("textbox", {
		name: "Join code",
		exact: true,
	});

	const joinButton = joinDialog.getByRole("button", {
		name: "Join class",
		exact: true,
	});

	// Precondition: Test Student has not joined CSC 4996.
	await expect(studentClassLink).toHaveCount(0);

	// Enter an invalid join code.
	await openJoinButton.first().click();
	await expect(joinDialog).toBeVisible();

	await codeInput.fill(invalidCode);
	await joinButton.click();

	// Verify the error appears and no class card is added.
	await expect(
		joinDialog.getByText("No class matches that code.", {
			exact: true,
		}),
	).toBeVisible();

	await expect(joinDialog).toBeVisible();
	await expect(studentClassLink).toHaveCount(0);

	// Enter the real join code.
	await codeInput.fill(realCode);
	await joinButton.click();

	// Verify the dialog closes and one CSC 4996 card appears.
	await expect(joinDialog).not.toBeVisible();
	await expect(studentClassLink).toHaveCount(1);
	await expect(studentClassLink).toBeVisible();

	// Find the nearest card container containing the description.
	const classCard = studentClassLink.locator(
		"xpath=ancestor-or-self::*[.//text()[normalize-space(.)='Class used for testing.']][1]",
	);

	await expect(classCard).toBeVisible();
	await expect(classCard.getByText(description, { exact: true })).toBeVisible();

	// Step 3: Try to join CSC 4996 again.
	await openJoinButton.first().click();
	await expect(joinDialog).toBeVisible();

	await codeInput.fill(realCode);
	await joinButton.click();

	/// Verify the error message.
	await expect(joinDialog.getByRole("alert")).toHaveText("No class matches that code.");

	// Close the dialog before checking the dashboard.
	await joinDialog
		.getByRole("button", {
			name: "Close",
			exact: true,
		})
		.click();

	await expect(joinDialog).not.toBeVisible();

	// Verify the original card remains and no duplicate card is added.
	await expect(studentClassLink).toHaveCount(1);
	await expect(studentClassLink).toBeVisible();
});
