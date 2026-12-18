import { afterEach, describe, expect, it, vi } from "vitest";
import { historyContext, personContext, ungroundedNumbers } from "@/ai/context";
import { checkReview, draftReview, normaliseCheck, translateReviews } from "@/ai/features";
import { setTransportForTests, type ModelRequest } from "@/ai/gemini";
import type { ReviewCheck } from "@/ai/schemas";
import { person, review } from "../support/factories";

afterEach(() => setTransportForTests(null));

const rohan = person({ fullName: "Rohan Mehta", username: "rohan", jobTitle: "Reefer Truck Driver" });

describe("AI context (data minimisation)", () => {
  it("sends only first name and job title about a person", () => {
    expect(personContext(rohan)).toEqual({ firstName: "Rohan", jobTitle: "Reefer Truck Driver", pronouns: "they/them" });
  });

  it("uses only reviews before the month being written, newest first", () => {
    const reviews = [review(rohan.id, "2026-10", [4, 4, 4]), review(rohan.id, "2026-12", [5, 5, 5]), review(rohan.id, "2026-11", [4, 4, 5])];
    const ctx = historyContext(reviews, "2026-12");
    expect(ctx.recentReviews.map((r) => r.period)).toEqual(["2026-11", "2026-10"]);
    expect(ctx.reviewCount).toBe(2);
  });

  it("never leaks ids, usernames or surnames into the draft request", async () => {
    let seen: ModelRequest | undefined;
    setTransportForTests(async (req) => {
      seen = req;
      return JSON.stringify({ comment: "x".repeat(60), focusItem: "Be on time for every dispatch." });
    });
    const result = await draftReview({
      employee: rohan,
      period: "2026-12",
      scores: { outputQuality: 4, attendance: 3, teamwork: 4 },
      notes: "late twice",
      history: [review(rohan.id, "2026-11", [4, 4, 5])],
    });
    expect(result.ok).toBe(true);
    expect(seen!.prompt).toContain('"firstName": "Rohan"');
    expect(seen!.prompt).not.toContain(rohan.id);
    expect(seen!.prompt).not.toContain("Mehta");
    expect(seen!.prompt).not.toContain('"rohan"');
  });
});

describe("normaliseCheck (deterministic guard rails)", () => {
  const base: ReviewCheck = { verdict: "ready", issues: [], suggestedComment: null };

  it("adds a missing-focus issue when there is no focus item", () => {
    const out = normaliseCheck(base, "Solid month with accurate logs.", null);
    expect(out.verdict).toBe("needs_attention");
    expect(out.issues.map((i) => i.type)).toContain("missing_focus");
  });

  it("drops quotes the model did not copy exactly", () => {
    const out = normaliseCheck(
      {
        verdict: "needs_attention",
        issues: [
          { type: "vague", severity: "medium", dimension: null, quote: "good job", explanation: "e", suggestion: "s" },
          { type: "vague", severity: "medium", dimension: null, quote: "words never written", explanation: "e", suggestion: "s" },
        ],
        suggestedComment: "rewrite",
      },
      "Overall a good job this month.",
      "Be on time.",
    );
    expect(out.issues.map((i) => i.quote)).toEqual(["good job", ""]);
  });

  it("recomputes the verdict from severities, so low-only issues are ready", () => {
    const out = normaliseCheck(
      {
        verdict: "needs_attention",
        issues: [{ type: "vague", severity: "low", dimension: null, quote: "", explanation: "e", suggestion: "s" }],
        suggestedComment: "rewrite",
      },
      "Comment text here.",
      "Focus item.",
    );
    expect(out).toMatchObject({ verdict: "ready", suggestedComment: null });
  });

  it("checkReview applies the guard rails to the model output", async () => {
    setTransportForTests(async () => JSON.stringify({ verdict: "ready", issues: [], suggestedComment: null }));
    const result = await checkReview({
      employee: rohan,
      scores: { outputQuality: 4, attendance: 4, teamwork: 4 },
      comment: "Accurate logs and on time all month.",
      focusItem: "",
      lastFocusItem: null,
    });
    expect(result.ok && result.data.verdict).toBe("needs_attention");
  });
});

describe("ungroundedNumbers (team pulse grounding)", () => {
  const stats = { averages: { attendance: { current: 3.5, delta: -0.8 } }, reviewed: 20, people: 7 };
  it("accepts numbers that appear in the statistics", () => {
    expect(ungroundedNumbers("Attendance fell by 0.8 to 3.5 across 20 people; 7 dropped.", stats)).toEqual([]);
  });
  it("reports invented numbers", () => {
    expect(ungroundedNumbers("Attendance fell 15% to 3.2.", stats)).toEqual(["15", "3.2"]);
  });
});

describe("translateReviews", () => {
  const r1 = review(rohan.id, "2026-11", [4, 4, 5], { comment: "Strong month.", focusItem: "Mentor a driver." });
  const r2 = review(rohan.id, "2026-10", [4, 4, 4], { comment: "Good month.", focusItem: null });

  it("only sends uncached reviews, maps refs back and saves each one", async () => {
    let seen: ModelRequest | undefined;
    setTransportForTests(async (req) => {
      seen = req;
      return JSON.stringify({ items: [{ ref: "r1", comment: "अच्छा महीना।", focusItem: "should be dropped" }] });
    });
    const save = vi.fn(async () => {});
    const result = await translateReviews({
      reviews: [r1, r2],
      language: "hi",
      cached: new Map([[r1.id, { comment: "मज़बूत महीना।", focusItem: "एक ड्राइवर को सिखाएँ।" }]]),
      save,
      hashFor: () => "h",
    });
    expect(seen!.prompt).toContain("Good month.");
    expect(seen!.prompt).not.toContain("Strong month.");
    expect(seen!.prompt).toContain("Hindi");
    expect(result.ok && result.data).toEqual({
      [r1.id]: { comment: "मज़बूत महीना।", focusItem: "एक ड्राइवर को सिखाएँ।" },
      [r2.id]: { comment: "अच्छा महीना।", focusItem: null }, // original had no focus item
    });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("makes no AI call when everything is cached", async () => {
    const transport = vi.fn();
    setTransportForTests(transport);
    const result = await translateReviews({
      reviews: [r1],
      language: "hi",
      cached: new Map([[r1.id, { comment: "x", focusItem: null }]]),
      save: async () => {},
      hashFor: () => "h",
    });
    expect(result.ok).toBe(true);
    expect(transport).not.toHaveBeenCalled();
  });

  it("fails cleanly when the model drops an item", async () => {
    setTransportForTests(async () => JSON.stringify({ items: [] }));
    const result = await translateReviews({ reviews: [r2], language: "ta", cached: new Map(), save: async () => {}, hashFor: () => "h" });
    expect(result).toMatchObject({ ok: false, reason: "invalid_output" });
  });
});
