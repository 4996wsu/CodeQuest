//11.29 - Haniah Ahmed - checking if the new password saves correctly

import { test, expect } from "@playwright/test";
import { accounts } from "./helpers/accounts";
import { makeClient } from "./helpers/supabase";

const { email, password: oldPassword } = accounts.newPassword;
const newPassword = `${oldPassword}-new`;

// put the old password back, even if the test failed
test.afterAll(async () => {
	const supabase = makeClient();
	const { error } = await supabase.auth.signInWithPassword({ email, password: newPassword });
	if (!error) {
		await supabase.auth.updateUser({ password: oldPassword });
	}
});

test("UT-4 New password works and old password doesn't", async ({ page }) => {
	//make sure password has been reset to the new one
	const supabase = makeClient();
	await supabase.auth.signInWithPassword({ email, password: oldPassword });
	await supabase.auth.updateUser({ password: newPassword });

	//try the old password, it should be rejected
	await page.goto("/sign-in");
	await page.getByLabel("Email", { exact: true }).fill(email);
	await page.getByLabel("Password", { exact: true }).fill(oldPassword);
	await page.getByRole("button", { name: "Sign in", exact: true }).click();
	await expect(page.getByText("Invalid login credentials")).toBeVisible();

	//try the new password, you should sign in
	await page.getByLabel("Password", { exact: true }).fill(newPassword);
	await page.getByRole("button", { name: "Sign in", exact: true }).click();
	await expect(page).toHaveURL("/dashboard");
});
