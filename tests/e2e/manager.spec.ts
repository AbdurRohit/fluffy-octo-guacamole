import { expect, test } from "@playwright/test";
import { AI_DOWN_URL, login, score, submitReview } from "./helpers";

test.describe.configure({ mode: "serial" });

test.describe("manager review flow", () => {
  test("dashboard shows December progress, team pulse and the checklist", async ({ page }) => {
    await login(page, "meera");
    await expect(page.getByRole("heading", { name: "Team check-ins", level: 1 })).toBeVisible();
    await expect(page.getByText("9/20")).toBeVisible();
    const pulse = page.getByTestId("team-pulse");
    await expect(pulse).toBeVisible();
    await expect(pulse.getByText(/Partial month|unavailable|busy|quota/i).first()).toBeVisible({ timeout: 60_000 });
    await page.getByRole("tab", { name: /To review \(11\)/ }).click();
    await expect(page.getByRole("row").filter({ hasText: "Kavya Nair" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "Priya Iyer" })).toHaveCount(0);
  });

  test("switching month shows that month's data", async ({ page }) => {
    await login(page, "meera");
    await page.getByTestId("month-select").locator("..").click();
    await page.getByRole("option", { name: "November 2026" }).click();
    await expect(page).toHaveURL(/period=2026-11/);
    await expect(page.getByText("20/20")).toBeVisible();
  });

  test("write a review with the AI draft and the AI check, then see it as the employee", async ({ page, browser }) => {
    await login(page, "meera");
    await page.getByRole("row").filter({ hasText: "Kavya Nair" }).getByRole("link", { name: "Review" }).click();
    await expect(page.getByRole("heading", { name: "Kavya Nair" })).toBeVisible();

    // AI brief streams in.
    await expect(page.getByTestId("review-brief")).toBeVisible();

    // Draft needs all scores first.
    await page.getByTestId("draft-button").click();
    await expect(page.getByText("Set all three scores first")).toBeVisible();

    await score(page, "Output Quality", 4);
    await score(page, "Attendance", 5);
    await score(page, "Teamwork", 3);
    await page.getByTestId("notes").fill("joined 4 of 5 huddles this month. shared route changes in the drivers group most days. one missed handover on 9th.");
    await page.getByTestId("draft-button").click();
    await expect(page.getByTestId("comment")).not.toHaveValue("", { timeout: 60_000 });
    await expect(page.getByTestId("focus-item")).not.toHaveValue("");

    await submitReview(page);
    await expect(page.getByText("Review submitted for Kavya")).toBeVisible();

    // Dashboard reflects it.
    await page.getByRole("link", { name: "Back to team" }).or(page.getByRole("link", { name: /Next: review/ })).first().click();
    await page.goto("/manager");
    await expect(page.getByText("10/20")).toBeVisible();

    // Employee sees it at the top of their timeline.
    const kavya = await browser.newPage();
    await login(kavya, "kavya");
    await expect(kavya.getByTestId("timeline-item").first()).toContainText("December 2026");
    await kavya.close();
  });

  test("editing the same month updates the review instead of duplicating it", async ({ page }) => {
    await login(page, "meera");
    await page.getByRole("row").filter({ hasText: "Kavya Nair" }).getByRole("link", { name: "Edit" }).click();
    await expect(page.getByText("Editing submitted review")).toBeVisible();
    await score(page, "Teamwork", 4);
    await submitReview(page);
    await expect(page.getByText("Review updated for Kavya")).toBeVisible();
    await page.goto(`/manager/employees/${page.url().split("/review/")[1]!.split("?")[0]}`);
    await expect(page.getByTestId("timeline-item").filter({ hasText: "December 2026" })).toHaveCount(1);
  });

  test("the AI check catches a vague review and offers a rewrite", async ({ page }) => {
    await login(page, "meera");
    await page.getByRole("row").filter({ hasText: "Vikram Singh" }).getByRole("link", { name: "Review" }).click();
    await score(page, "Output Quality", 3);
    await score(page, "Attendance", 3);
    await score(page, "Teamwork", 2);
    await page.getByTestId("comment").fill("Good work this month, keep it up. Great team player.");
    await page.getByTestId("submit-review").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 60_000 });
    await expect(dialog.getByTestId("check-issues")).toContainText(/Score and comment disagree|Too vague/);
    await dialog.getByRole("button", { name: "Edit myself" }).click();
    await expect(dialog).toBeHidden();
  });

  test("the review still saves when the AI is down", async ({ page }) => {
    await login(page, "meera", AI_DOWN_URL);
    await page.goto(`${AI_DOWN_URL}/manager`);
    // The dashboard still renders. (Team pulse may legitimately come from the
    // shared cache, so we assert on uncached AI below.)
    await expect(page.getByTestId("team-pulse")).toBeVisible({ timeout: 60_000 });
    // Suresh has never been opened, so his brief cannot be cached.
    await page.getByRole("row").filter({ hasText: "Suresh Kumar" }).getByRole("link", { name: "Review" }).click();
    await expect(page.getByTestId("review-brief")).toContainText(/busy|unreachable|unusable|quota/i, { timeout: 60_000 });
    await score(page, "Output Quality", 4);
    await score(page, "Attendance", 3);
    await score(page, "Teamwork", 4);
    await page.getByTestId("comment").fill("Preventive maintenance jobs were done on schedule. Two late starts this month.");
    await page.getByTestId("focus-item").fill("Be on site 10 minutes before every shift.");
    await submitReview(page);
    await expect(page.getByText(/AI check was unavailable/)).toBeVisible();
  });
});
