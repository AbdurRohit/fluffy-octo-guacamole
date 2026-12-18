import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.describe("employee view", () => {
  test("shows history, current focus and an AI summary", async ({ page }) => {
    await login(page, "rohan");
    await expect(page.getByRole("heading", { name: "Hi Rohan" })).toBeVisible();
    await expect(page.getByTestId("timeline-item")).toHaveCount(6);
    await expect(page.getByTestId("timeline-item").first()).toContainText("November 2026");
    await expect(page.getByTestId("current-focus")).toContainText("Mentor one newer driver");
    await expect(page.getByTestId("summary")).toBeVisible();
    // Employees never see other people's data or manager-only AI flags.
    await expect(page.getByText("AI check passed")).toHaveCount(0);
  });

  test("translates feedback into the preferred language and back", async ({ page }) => {
    await login(page, "rohan"); // prefers Marathi
    await page.getByRole("button", { name: /Read in मराठी/ }).click();
    await expect(page.getByTestId("translation-notice")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId("timeline-item").first()).toContainText(/[\u0900-\u097F]/);
    await page.getByLabel("Original").check();
    await expect(page.getByTestId("timeline-item").first()).toContainText("Strong month during the festival peak");
  });

  test("a new joiner sees only their own months", async ({ page }) => {
    await login(page, "zoya");
    await expect(page.getByTestId("timeline-item")).toHaveCount(3);
  });
});
