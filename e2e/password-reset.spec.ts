//12.1 - Haniah Ahmed - integration test for the password reset

//relevant imports
import { test, expect, type Page } from "@playwright/test";
import { makeClient } from "../tests/unit-haniah/helpers/supabase";

//variables, new and old credentials
const email = process.env.TEST_RESET_EMAIL!;
const oldPassword = process.env.TEST_RESET_PASSWORD!;
const newPassword = process.env.TEST_RESET_NEW_PASSWORD!;

//helper func: fills out sign in page with neccessary credentials and presses the button
async function signIn(page: Page, email: string, password: string) {
	await page.getByLabel("Email", { exact: true }).fill(email);
	await page.getByLabel("Password", { exact: true }).fill(password);
	await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

//cleanup: put the old password back, even if the test failed
test.afterAll(async () => {
	const supabase = makeClient();
	const { error } = await supabase.auth.signInWithPassword({ email, password: newPassword });
	if (!error) {
		await supabase.auth.updateUser({ password: oldPassword });
	}
});

test("IT-3 Password reset", async ({ page }) => {
	//step 1: on the sign in page, click "Forgot password?"
	await page.goto("/sign-in");
	await page.getByRole("button", { name: "Forgot password?" }).click();
	const dialog = page.getByRole("dialog");

	//step 2: an email without an @ is blocked, so no email is sent
	await dialog.getByLabel("Email").fill("not-an-email");
	await dialog.getByRole("button", { name: "Send reset link" }).click();
	await expect(dialog.getByText("Please check your email")).toHaveCount(0);

	//step 3: a real email shows the "check your email" message
	await dialog.getByLabel("Email").fill(email);
	await dialog.getByRole("button", { name: "Send reset link" }).click();
	await expect(dialog.getByText("Please check your email")).toBeVisible();
	await dialog.getByRole("button", { name: "Done" }).click();

	//step 4: (email link checked by hand) sign in and open the new password page
	await signIn(page, email, oldPassword);
	await expect(page).toHaveURL("/dashboard");
	await page.goto("/reset-password");

	//step 5: a short password is blocked
	await page.getByLabel("New password").fill("short");
	await page.getByRole("button", { name: "Update password" }).click();
	await expect(page.getByText("Password updated")).toHaveCount(0);

	//step 6: a good password is saved
	await page.getByLabel("New password").fill(newPassword);
	await page.getByRole("button", { name: "Update password" }).click();
	await expect(page.getByText("Password updated")).toBeVisible();

	//sign out by clearing the login cookies (like opening a new private window)
	await page.context().clearCookies();

	//step 7: the old password doesn't work anymore
	await page.goto("/sign-in");
	await signIn(page, email, oldPassword);
	await expect(page.getByText("Invalid login credentials")).toBeVisible();

	//step 8: the new password works and opens the dashboard
	await signIn(page, email, newPassword);
	await expect(page).toHaveURL("/dashboard");
});
