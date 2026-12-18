import { describe, expect, it } from "vitest";
import { buildSeedReviews, SEED_EMPLOYEES } from "@db/seed/data";

const reviews = buildSeedReviews();
const scoresOf = (username: string, dim: 0 | 1 | 2) =>
  reviews.filter((r) => r.username === username).sort((a, b) => a.period.localeCompare(b.period)).map((r) => r.scores[dim]);

describe("seed data", () => {
  it("has 20 employees with unique usernames", () => {
    expect(SEED_EMPLOYEES).toHaveLength(20);
    expect(new Set(SEED_EMPLOYEES.map((e) => e.username)).size).toBe(20);
  });

  it("is deterministic", () => {
    expect(buildSeedReviews()).toEqual(reviews);
  });

  it("satisfies the database constraints", () => {
    for (const r of reviews) {
      expect(r.scores.every((s) => Number.isInteger(s) && s >= 1 && s <= 5)).toBe(true);
      expect(r.comment.trim().length).toBeGreaterThanOrEqual(20);
      expect((r.focus_item ?? "").length).toBeLessThanOrEqual(500);
    }
    const keys = reviews.map((r) => `${r.username}:${r.period}`);
    expect(new Set(keys).size).toBe(keys.length); // one review per person per month
  });

  it("plants the story patterns the AI should find", () => {
    expect(scoresOf("rohan", 1)).toEqual([2, 2, 3, 3, 4, 4]); // attendance improving
    expect(scoresOf("kavya", 2)).toEqual([4, 4, 4, 3, 3, 2]); // teamwork declining
    expect(reviews.filter((r) => r.username === "zoya").map((r) => r.period)).toEqual(["2026-09", "2026-10", "2026-11"]);
    expect(reviews.filter((r) => r.period === "2026-12")).toHaveLength(9);
  });
});
