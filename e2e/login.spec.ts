//11.29 - Haniah Ahmed - the login testing
import { test, expect } from "@playwright/test";

test("UT-3 Login button signs in and opens the dashboard", async ({ page }) => {
	//on the login page
	await page.goto("/sign-in");

	//add the eamail and password
	await page.getByLabel("Email", { exact: true }).fill("UT1haniahTest@gmail.com");
	await page.getByLabel("Password", { exact: true }).fill("UT1@haniahTest");

	//click on the login button
	await page.getByRole("button", { name: "Sign in", exact: true }).click();

	//reroute to dashboard
	await expect(page).toHaveURL("/dashboard");
});
