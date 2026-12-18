import { expect, type Page } from "@playwright/test";

export const PASSWORD = process.env.DEMO_PASSWORD ?? "crystal-demo-2026";

export async function login(page: Page, username: string, baseURL?: string) {
  await page.goto(`${baseURL ?? ""}/login`);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Pick 1-5 for a dimension on the review form. */
export async function score(page: Page, dimension: "Output Quality" | "Attendance" | "Teamwork", value: number) {
  await page.getByRole("button", { name: new RegExp(`^${dimension} ${value}:`) }).click();
}

/**
 * Submit the review form. If the AI check opens its dialog, choose
 * "Submit anyway". Resolves once the saved confirmation is visible.
 */
export async function submitReview(page: Page) {
  await page.getByTestId("submit-review").click();
  const saved = page.getByTestId("review-saved");
  const dialog = page.getByRole("dialog");
  await expect(saved.or(dialog)).toBeVisible({ timeout: 60_000 });
  if (await dialog.isVisible()) {
    await dialog.getByRole("button", { name: "Submit anyway" }).click();
  }
  await expect(saved).toBeVisible({ timeout: 30_000 });
}

/** Second server started by playwright.config.ts with a broken Gemini key. */
export const AI_DOWN_URL = "http://localhost:3101";
