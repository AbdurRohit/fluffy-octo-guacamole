import { expect, test } from "@playwright/test";
import { login, PASSWORD } from "./helpers";

test.describe("login and access control", () => {
  test("unauthenticated visitors are sent to login, keeping where they wanted to go", async ({ page }) => {
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/login\?next=%2Fmanager/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });

  test("wrong password shows a generic error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill("meera");
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    // Filter: Next.js's route announcer is also role="alert".
    const error = page.getByRole("alert").filter({ hasText: /\S/ });
    await expect(error).toHaveText("Username or password is incorrect.");
    await page.getByLabel("Username").fill("nobody");
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(error).toHaveText("Username or password is incorrect.");
  });

  test("many successful sign-ins in a row are never rate-limited", async ({ page }) => {
    for (let i = 0; i < 12; i++) {
      await login(page, i % 2 ? "meera" : "rohan");
      await page.context().clearCookies();
    }
  });

  test("demo account chips fill the form", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Meera Kapoor/ }).click();
    await expect(page.getByLabel("Username")).toHaveValue("meera");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/manager$/);
  });

  test("an employee cannot open manager pages", async ({ page }) => {
    await login(page, "rohan");
    await expect(page).toHaveURL(/\/employee$/);
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/employee$/);
    await page.goto("/manager/review/00000000-0000-4000-8000-000000000000");
    await expect(page).toHaveURL(/\/employee$/);
  });

  test("a manager cannot open the employee area, or an unknown employee", async ({ page }) => {
    await login(page, "meera");
    await page.goto("/employee");
    await expect(page).toHaveURL(/\/manager$/);
    await page.goto("/manager/employees/00000000-0000-4000-8000-000000000000");
    await expect(page.getByText("Not found")).toBeVisible();
  });

  test("next= cannot redirect outside the user's area", async ({ page }) => {
    await page.goto("/login?next=https://evil.example.com");
    await page.getByLabel("Username").fill("meera");
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/localhost:\d+\/manager$/);
  });

  test("sign out ends the session", async ({ page }) => {
    await login(page, "meera");
    await page.getByRole("button", { name: "Sign out" }).first().click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/login/);
  });
});
