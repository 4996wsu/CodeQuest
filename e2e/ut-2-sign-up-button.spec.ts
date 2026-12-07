//11.29 - Haniah Ahmed - the unit test filw with playwright

import { test, expect } from "@playwright/test";

test("UT-2 Create account button opens the sign-up page", async ({ page }) => {
	//before: signed ot and on homepage
	await page.goto("/");

	//click top right button
	await page.getByRole("link", { name: "Create account" }).click();

	//expect sig up page
	await expect(page).toHaveURL("/sign-up");
});
