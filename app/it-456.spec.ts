import { test, expect } from "@playwright/test";

// IT-4: Instructor Creates a Class
test.describe("IT-4", () => {
	test.use({
		storageState: "playwright/.auth/professor.json",
	});

	test("Instructor Creates a Class", async ({ page, context }) => {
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
});

// IT-6: Instructor Creates a Challenge
test.describe("IT-6", () => {
	test.use({
		storageState: "playwright/.auth/professor.json",
	});

	test("Instructor Creates a Challenge", async ({ page }) => {
		test.setTimeout(300_000);

		const className = "CSC 4996";
		const challengeName = "Loops & Arrays";
		const problem =
			"Read an integer n and print the first n even numbers starting at 0, one per line.";

		const output1 = "0\n2\n4";
		const output2 = "0\n2\n4\n6\n8";

		// Sign in as Professor and open CSC 4996.
		await page.goto("http://localhost:3000/dashboard");

		const classLink = page.getByRole("link", {
			name: className,
			exact: true,
		});

		await expect(classLink).toBeVisible();
		await classLink.click();

		await expect(page).toHaveURL(/\/dashboard\/classes\/[^/]+\/?$/);

		// Click Create a challenge
		const createChallengeLink = page.getByRole("link", {
			name: "Create a challenge",
			exact: true,
		});

		await expect(createChallengeLink).toBeVisible({
			timeout: 10_000,
		});

		await createChallengeLink.click();

		await expect(page).toHaveURL(/\/challenges\/new\/?$/);

		const nameInput = page.getByLabel("Name", {
			exact: true,
		});

		const pointsInput = page.getByLabel("Points", {
			exact: true,
		});

		const problemInput = page.getByLabel("Problem", {
			exact: true,
		});

		const createButton = page.getByRole("button", {
			name: "Create challenge",
			exact: true,
		});

		// Leave every field blank and click "Create challenge."
		await expect(nameInput).toBeVisible();
		await createButton.click();

		// Verify that the creation form remains open.
		await expect(page).toHaveURL(/\/challenges\/new\/?$/);
		await expect(nameInput).toBeVisible();
		await expect(nameInput).toBeEmpty();

		// Enter the challenge information.
		await nameInput.fill(challengeName);
		await pointsInput.fill("10");
		await problemInput.fill(problem);

		const testInputs = page.getByLabel("Input", {
			exact: true,
		});

		const expectedOutputs = page.getByLabel("Expected output", {
			exact: true,
		});

		const addTestCaseButton = page.getByRole("button", {
			name: "Add test case",
			exact: true,
		});

		// Add test case 1 if the form does not already provide one.
		if ((await testInputs.count()) === 0) {
			await addTestCaseButton.click();
		}

		await expect(testInputs.nth(0)).toBeVisible();
		await testInputs.nth(0).fill("3");
		await expectedOutputs.nth(0).fill(output1);

		// Add test case 2 if needed.
		if ((await testInputs.count()) < 2) {
			await addTestCaseButton.click();
		}

		await expect(testInputs.nth(1)).toBeVisible();
		await testInputs.nth(1).fill("5");
		await expectedOutputs.nth(1).fill(output2);

		// Place a pin at an outdoor campus spot.
		const map = page.locator(".mapboxgl-canvas");

		await expect(map).toBeVisible();

		// the intended campus spot is at the map's center.
		await map.click();

		await expect(page.locator(".mapboxgl-marker")).toBeVisible();

		// Select the 75 ft  Outdoor spot radius.
		const outdoorRadius = page.getByRole("radio", {
			name: /75\s*ft.*Outdoor spot/i,
		});

		await expect(outdoorRadius).toBeVisible();
		await outdoorRadius.check();
		await expect(outdoorRadius).toBeChecked();

		// Verify that the form will submit a radius of 75 ft.
		await expect(page.locator('input[type="hidden"][name="radius"]')).toHaveValue("75");

		// Clear test case 2's expected output.
		await expectedOutputs.nth(1).clear();
		await expect(expectedOutputs.nth(1)).toBeEmpty();

		// Re enter the expected output.
		await expectedOutputs.nth(1).fill(output2);
		await expect(expectedOutputs.nth(1)).toHaveValue(output2);

		// Click Create challenge
		await createButton.click();

		//successful creation returns to the class challenge list.
		await expect(
			page.getByRole("link", {
				name: challengeName,
				exact: true,
			}),
		).toBeVisible();
	});
});

// IT-5: Student Joins a Class

test.describe("IT-5", () => {
	test.use({
		storageState: "playwright/.auth/student.json",
	});

	test("Student Joins a Class", async ({ page }) => {
		const studentPage = page;
		const baseURL = "http://localhost:3000";
		const className = "CSC 4996";
		const description = "Class used for testing.";

		const realCode = process.env.IT5_JOIN_CODE?.trim();

		if (!realCode) {
			throw new Error("Set IT5_JOIN_CODE to the real CSC 4996 join code.");
		}

		// Change exactly one character to create the invalid test code.
		const lastCharacter = realCode.slice(-1);
		const replacement = lastCharacter === "a" ? "b" : "a";
		const invalidCode = realCode.slice(0, -1) + replacement;

		expect(invalidCode).not.toBe(realCode);

		// Student opens the dashboard.
		await studentPage.goto(`${baseURL}/dashboard`);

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
});
