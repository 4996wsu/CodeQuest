import { expect, test as setup } from "@playwright/test";
import { accounts } from "./helpers/accounts";
import { admin, findUserId } from "./helpers/admin";

setup("create test accounts", async () => {
	for (const { email, password, name, role } of Object.values(accounts)) {
		const existingId = await findUserId(email);

		if (existingId) {
			const { error } = await admin.auth.admin.deleteUser(existingId);

			if (error) throw error;
		}

		const { error } = await admin.auth.admin.createUser({
			email,
			password,
			email_confirm: true,
			user_metadata: { name, role },
		});

		if (error) throw error;
	}
});

for (const role of ["professor", "student"] as const) {
	setup(`sign in as ${role}`, async ({ page }) => {
		const { email, password } = accounts[role];

		await page.goto("/sign-in");
		await page.getByLabel("Email", { exact: true }).fill(email);
		await page.getByLabel("Password", { exact: true }).fill(password);
		await page.getByRole("button", { name: "Sign in", exact: true }).click();
		await expect(page).toHaveURL("/dashboard");

		await page.context().storageState({ path: `playwright/.auth/${role}.json` });
	});
}
