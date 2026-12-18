// Output contracts for every AI feature. Sent to Gemini as JSON Schema and
// used again to validate what comes back.
import { z } from "zod";

const dimension = z.enum(["outputQuality", "attendance", "teamwork"]);

/**
 * Short free text. `target` is a length the model is asked to keep to; the
 * hard limit is twice that, only to stop runaway output. One slightly long
 * sentence should not throw away an otherwise good answer.
 */
function text(target: number, hint?: string) {
  return z
    .string()
    .max(target * 2)
    .describe([hint, `Keep it under ${target} characters.`].filter(Boolean).join(" "));
}

// 1. Draft from rough notes ---------------------------------------------------
export const DraftSchema = z.object({
  comment: z
    .string()
    .min(40)
    .max(1500)
    .describe("The review comment, 60-150 words, addressed to the employee in second person ('you')."),
  focusItem: z
    .string()
    .min(10)
    .max(240)
    .describe("ONE concrete, checkable goal for next month, under 25 words."),
});
export type Draft = z.infer<typeof DraftSchema>;

// 2+4. Pre-submit review check -------------------------------------------------
export const ISSUE_TYPES = ["score_mismatch", "vague", "personality", "harsh", "no_example", "missing_focus", "bias"] as const;

export const ReviewCheckSchema = z.object({
  verdict: z.enum(["ready", "needs_attention"]),
  issues: z
    .array(
      z.object({
        type: z.enum(ISSUE_TYPES),
        severity: z.enum(["high", "medium", "low"]),
        dimension: dimension.nullable().describe("Which score this is about, or null if general."),
        quote: text(300, "The exact words from the comment or focus item this is about, or an empty string."),
        explanation: text(300, "Why this is a problem, one sentence."),
        suggestion: text(300, "What to write instead, one sentence."),
      }),
    )
    .max(6),
  suggestedComment: z
    .string()
    .max(1500)
    .nullable()
    .describe("A rewrite of the comment that fixes the issues using only the manager's facts. null when verdict is ready."),
});
export type ReviewCheck = z.infer<typeof ReviewCheckSchema>;
export type ReviewIssue = ReviewCheck["issues"][number];

// 3. Pre-review brief -------------------------------------------------------------
export const BriefSchema = z.object({
  headline: text(220, "One sentence: the most important thing to know before writing this review."),
  lastFocus: z
    .object({
      item: text(300, "Last month's focus item, quoted."),
      whatToCheck: text(300, "What the manager should check this month to judge it."),
    })
    .nullable(),
  trends: z
    .array(z.object({ dimension, note: text(240) }))
    .max(3)
    .describe("Only trends present in the computed statistics."),
  talkingPoints: z.array(text(220)).max(3).describe("Questions or points for the check-in conversation."),
});
export type Brief = z.infer<typeof BriefSchema>;

// 5. Team pulse ------------------------------------------------------------------
export const TeamPulseSchema = z.object({
  headline: text(220),
  observations: z
    .array(
      z.object({
        kind: z.enum(["concern", "watch", "positive"]),
        title: text(90),
        detail: text(400, "Use only numbers from the statistics."),
        people: z.array(z.string()).max(8).describe("Names exactly as given in the statistics."),
      }),
    )
    .min(1)
    .max(5),
  suggestedActions: z.array(text(220)).max(3),
});
export type TeamPulse = z.infer<typeof TeamPulseSchema>;

// 6. Performance summary -------------------------------------------------------------
export const SummarySchema = z.object({
  overview: text(600, "2-3 sentences."),
  trajectory: z.enum(["improving", "steady", "declining", "mixed"]),
  strengths: z.array(text(220)).max(3),
  growthAreas: z.array(text(220)).max(3),
  focusFollowThrough: z
    .array(
      z.object({
        period: z.string().describe("YYYY-MM of the review that set the focus item."),
        focusItem: text(300),
        outcome: z.enum(["achieved", "partly", "not_yet", "unclear"]),
        evidence: text(240, "What the following month's review shows."),
      }),
    )
    .max(6),
});
export type Summary = z.infer<typeof SummarySchema>;

// 7. Translation ---------------------------------------------------------------------
export const TranslationSchema = z.object({
  items: z.array(
    z.object({
      ref: z.string(),
      comment: z.string(),
      focusItem: z.string().nullable(),
    }),
  ),
});
export type Translation = z.infer<typeof TranslationSchema>;
