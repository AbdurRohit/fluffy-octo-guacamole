import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.describe("mobile layout", () => {
  test("manager dashboard and review form fit a phone screen", async ({ page }) => {
    await login(page, "meera");
    await expect(page.getByRole("heading", { name: "Team check-ins", level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    // Harish is never reviewed by the other tests, so the button always says "Review".
    await page.getByRole("row").filter({ hasText: "Harish Gowda" }).getByRole("link", { name: "Review" }).click();
    await expect(page.getByTestId("review-form")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });

  test("employee timeline fits a phone screen", async ({ page }) => {
    await login(page, "priya");
    await expect(page.getByTestId("timeline-item").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });
});
