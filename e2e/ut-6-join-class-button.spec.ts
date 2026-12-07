import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";
import { accounts } from "./helpers/accounts";
import { admin, findUserId } from "./helpers/admin";

const joinCode = randomUUID().replaceAll("-", "").slice(0, 10);

test.beforeAll(async () => {
	const professorId = await findUserId(accounts.professor.email);

	if (!professorId) throw new Error("The setup project didn't create the professor account.");

	const { error } = await admin.from("Classes").insert({
		ProfessorID: professorId,
		ClassName: "Java",
		Description: "Class used for UT-6.",
		ClassCode: joinCode,
	});

	if (error) throw error;
});

test.use({
	storageState: "playwright/.auth/student.json",
});

test("UT-6: Join Class", async ({ page }) => {
	await page.goto("/dashboard");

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
		.fill(joinCode);

	await page
		.getByRole("button", {
			name: "Join class",
		})
		.click();

	// Verify Java appears after joining
	await expect(javaClass).toBeVisible();
});
