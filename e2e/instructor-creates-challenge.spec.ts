import { test, expect } from "@playwright/test";

test.use({
	storageState: "playwright/.auth/professor.json",
});

test("IT-6: Instructor Creates a Challenge", async ({ page }) => {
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
