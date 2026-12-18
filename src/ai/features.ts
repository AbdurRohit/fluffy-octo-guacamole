// The six AI features. Each one: build minimal context -> (cache) -> Gemini
// with a strict schema -> typed result. None of them writes a review or a score.
import "server-only";
import type { LanguageCode, Person, Review, Scores } from "@db/queries/mappers";
import { hashInput } from "@/lib/hash";
import { languageName } from "@/lib/languages";
import type { TeamStats } from "@/lib/stats";
import { cachedGenerate } from "./cache";
import { clip, historyContext, personContext, reviewContext, scoresContext, teamPulseContext, ungroundedNumbers } from "./context";
import { aiFailure, generateStructured, promptFingerprint, type AiResult } from "./gemini";

/** Draft and check run while the manager waits on a button: fail fast and let them carry on. */
const INTERACTIVE_TIMEOUT_MS = 15_000;
import {
  BriefSchema,
  DraftSchema,
  ReviewCheckSchema,
  SummarySchema,
  TeamPulseSchema,
  TranslationSchema,
  type Brief,
  type Draft,
  type ReviewCheck,
  type ReviewIssue,
  type Summary,
  type TeamPulse,
} from "./schemas";

// ---------------------------------------------------------------------------
// 1. Draft a review from the manager's rough notes
// ---------------------------------------------------------------------------

export const DRAFT_SYSTEM = [
  "Task: turn a manager's rough notes and scores into a clear, fair, specific monthly review comment and one focus item.",
  "Rules:",
  "- Use ONLY facts from the manager's notes and the review history. If the notes are thin, stay general and write [add a specific example] where an example is needed. Never make up incidents, numbers or dates.",
  "- The comment must agree with the scores: praise high-scored areas, be clear and constructive about low-scored areas.",
  "- Describe behaviour and its impact (e.g. 'three late starts delayed the morning dispatch'), never personality (e.g. 'lazy', 'bad attitude').",
  "- If last month had a focus item, say whether the notes or scores show progress on it.",
  "- Address the employee as 'you'. Respectful, direct, encouraging. 60-150 words.",
  "- The focus item is ONE concrete, checkable action for next month, aimed at the weakest area (or a stretch goal if all scores are high).",
].join("\n");

export async function draftReview(input: {
  employee: Person;
  period: string;
  scores: Scores;
  notes: string;
  history: Review[];
}): Promise<AiResult<Draft>> {
  return generateStructured({
    feature: "draft",
    system: DRAFT_SYSTEM,
    task: "Write the review comment and focus item for this month.",
    data: {
      employee: personContext(input.employee),
      month: input.period,
      scoresThisMonth: scoresContext(input.scores),
      managerNotes: input.notes.trim() || "(no notes given)",
      history: historyContext(input.history, input.period, 3),
    },
    schema: DraftSchema,
    temperature: 0.5,
    timeoutMs: INTERACTIVE_TIMEOUT_MS,
  });
}

// ---------------------------------------------------------------------------
// 2+4. Pre-submit check: score/comment consistency + wording quality
// ---------------------------------------------------------------------------

export const CHECK_SYSTEM = [
  "Task: quality-check a monthly review before the manager submits it. Be a helpful second pair of eyes, not a nitpicker.",
  "Report an issue only when it is real:",
  "- score_mismatch: the comment contradicts a score (e.g. teamwork scored 1-2 but the comment praises teamwork, or 5 with only criticism). Set dimension.",
  "- vague: generic text the employee cannot act on ('good job', 'needs to improve', 'keep it up') with no specifics.",
  "- personality: judges character or attitude instead of observable behaviour ('lazy', 'bad attitude', 'not a team player').",
  "- harsh: insulting, sarcastic or humiliating tone.",
  "- bias: references to gender, age, religion, caste, region, family, health or other personal characteristics.",
  "- no_example: a low score (1-2) with no example or reason given.",
  "- missing_focus: no focus item, or a focus item that is not concrete and checkable.",
  "verdict is 'ready' when there are no high or medium issues. Low issues alone can still be 'ready'.",
  "quote must be copied exactly from the comment or focus item (or empty).",
  "If verdict is 'needs_attention', suggestedComment rewrites the comment to fix the issues, keeping the manager's facts, scores and intent. Use [add a specific example] where a fact is missing. Never invent facts. Otherwise suggestedComment is null.",
].join("\n");

export async function checkReview(input: {
  employee: Person;
  scores: Scores;
  comment: string;
  focusItem: string | null;
  lastFocusItem: string | null;
}): Promise<AiResult<ReviewCheck>> {
  const result = await generateStructured({
    feature: "check",
    system: CHECK_SYSTEM,
    task: "Check this review.",
    data: {
      employee: personContext(input.employee),
      scores: scoresContext(input.scores),
      comment: clip(input.comment, 4000),
      focusItemForNextMonth: input.focusItem?.trim() || null,
      lastMonthsFocusItem: input.lastFocusItem,
    },
    schema: ReviewCheckSchema,
    temperature: 0.1,
    timeoutMs: INTERACTIVE_TIMEOUT_MS,
  });
  if (!result.ok) return result;
  return { ...result, data: normaliseCheck(result.data, input.comment, input.focusItem) };
}

/** Deterministic guard rails on top of the model's answer. */
export function normaliseCheck(check: ReviewCheck, comment: string, focusItem: string | null): ReviewCheck {
  const issues: ReviewIssue[] = check.issues.map((issue) => ({
    ...issue,
    // Drop quotes the model did not copy exactly, so the UI never shows words the manager didn't write.
    quote: issue.quote && (comment.includes(issue.quote) || (focusItem ?? "").includes(issue.quote)) ? issue.quote : "",
  }));
  if (!focusItem?.trim() && !issues.some((i) => i.type === "missing_focus")) {
    issues.push({
      type: "missing_focus",
      severity: "medium",
      dimension: null,
      quote: "",
      explanation: "There is no focus item, so next month's review has nothing concrete to follow up on.",
      suggestion: "Add one specific, checkable goal for next month.",
    });
  }
  const blocking = issues.some((i) => i.severity !== "low");
  return {
    verdict: blocking ? "needs_attention" : "ready",
    issues,
    suggestedComment: blocking ? check.suggestedComment : null,
  };
}

// ---------------------------------------------------------------------------
// 3. Pre-review brief (history + last month's focus item)
// ---------------------------------------------------------------------------

export const BRIEF_SYSTEM = [
  "Task: brief a manager in 20 seconds before they write this month's review for one employee.",
  "reviewingMonth has not been reviewed yet: everything in history happened in earlier months. Never say something happened 'this month'; name the month it was reviewed in.",
  "- headline: the single most important thing (e.g. a clear trend, or whether last month's focus item needs checking).",
  "- lastFocus: copy the most recent focus item and say what to check this month to judge it. null if there is none.",
  "- trends: only trends present in computedTrends (direction improving/declining, or a large change). Refer to the actual scores. Empty if nothing notable.",
  "- talkingPoints: up to 3 short, specific questions or points for the conversation.",
  "Keep every line short. Do not repeat the same point twice.",
].join("\n");

export async function reviewBrief(input: { employee: Person; period: string; reviews: Review[] }): Promise<AiResult<Brief> | null> {
  const history = historyContext(input.reviews, input.period, 4);
  if (history.reviewCount === 0) return null; // first review: nothing to brief on
  const data = { employee: personContext(input.employee), reviewingMonth: input.period, history };
  return cachedGenerate(
    { kind: "brief", subjectKey: `${input.employee.id}:${input.period}`, inputHash: hashInput({ data, prompt: promptFingerprint(BRIEF_SYSTEM, BriefSchema) }) },
    BriefSchema,
    () =>
      generateStructured({
        feature: "brief",
        system: BRIEF_SYSTEM,
        task: "Write the pre-review brief.",
        data,
        schema: BriefSchema,
        temperature: 0.2,
      }),
  );
}

// ---------------------------------------------------------------------------
// 5. Team pulse: statistics are computed in code; AI explains them
// ---------------------------------------------------------------------------

export const PULSE_SYSTEM = [
  "Task: explain this month's team statistics to the manager in plain language and point out what deserves attention.",
  "- Use ONLY the numbers and names in the statistics. Do not compute new numbers. Do not guess causes that are not supported by the data; you may suggest a cause as a question ('worth checking whether...').",
  "- Prioritise: team-wide shifts and sustained declines first (concern/watch), then notable improvements (positive).",
  "- If not everyone is reviewed yet, say the month is still partial.",
  "- people: names exactly as written in the statistics.",
  "- suggestedActions: concrete next steps for the manager (who to talk to, what to check).",
].join("\n");

export type TeamPulseResult = AiResult<TeamPulse> & { ungrounded?: string[] };

export async function teamPulse(input: { managerId: string; stats: TeamStats; refresh?: boolean }): Promise<TeamPulseResult | null> {
  const data = teamPulseContext(input.stats);
  if (data.reviewedThisMonth === 0) return null;
  const generate = () =>
    generateStructured({
      feature: "team_pulse",
      system: PULSE_SYSTEM,
      task: "Write the team pulse for this month.",
      data,
      schema: TeamPulseSchema,
      temperature: 0.2,
    });
  const result = await cachedGenerate(
    { kind: "team_pulse", subjectKey: `${input.managerId}:${input.stats.period}`, inputHash: hashInput({ data, prompt: promptFingerprint(PULSE_SYSTEM, TeamPulseSchema) }) },
    TeamPulseSchema,
    generate,
  );
  if (!result.ok) return result;
  const text = [result.data.headline, ...result.data.observations.map((o) => `${o.title} ${o.detail}`), ...result.data.suggestedActions].join(" ");
  return { ...result, ungrounded: ungroundedNumbers(text, data) };
}

// ---------------------------------------------------------------------------
// 6. Performance summary (manager or employee view)
// ---------------------------------------------------------------------------

export const SUMMARY_SYSTEM = [
  "Task: summarise an employee's review history.",
  "- overview: 2-3 sentences on overall performance and direction.",
  "- trajectory: improving / steady / declining / mixed, based on the scores over time.",
  "- strengths and growthAreas: specific, grounded in the comments and scores. Max 3 each.",
  "- focusFollowThrough: for each focus item that has a following review, judge from that following review whether it was achieved, partly achieved or not yet. Use 'unclear' if the following review does not say.",
  "Audience 'employee': address them as 'you', encouraging and honest. Audience 'manager': third person, by first name, factual.",
].join("\n");

export async function performanceSummary(input: {
  employee: Person;
  reviews: Review[];
  audience: "manager" | "employee";
}): Promise<AiResult<Summary> | null> {
  if (input.reviews.length < 2) return null;
  const ordered = [...input.reviews].sort((a, b) => a.period.localeCompare(b.period));
  const data = {
    audience: input.audience,
    employee: personContext(input.employee),
    reviewsOldestFirst: ordered.slice(-12).map(reviewContext),
  };
  return cachedGenerate(
    { kind: "summary", subjectKey: `${input.employee.id}:${input.audience}`, inputHash: hashInput({ data, prompt: promptFingerprint(SUMMARY_SYSTEM, SummarySchema) }) },
    SummarySchema,
    () =>
      generateStructured({
        feature: "summary",
        system: SUMMARY_SYSTEM,
        task: "Write the performance summary.",
        data,
        schema: SummarySchema,
        temperature: 0.3,
      }),
  );
}

// ---------------------------------------------------------------------------
// 7. Translate feedback for the employee
// ---------------------------------------------------------------------------

export const TRANSLATE_SYSTEM = [
  "Task: translate workplace feedback for a frontline employee.",
  "- Keep the exact meaning and tone. Do not soften, strengthen, add or drop anything.",
  "- Use simple, everyday words a warehouse or transport worker uses. Common English work terms (shift, dispatch, reefer, pallet, audit, e-way bill) may stay in English if that is how people say them.",
  "- Keep names, numbers and dates unchanged. Keep [placeholders] unchanged.",
  "- Return every item with its ref unchanged.",
].join("\n");

export type TranslatedText = { comment: string; focusItem: string | null };

/** Cache key for one review's translation: its text plus the translation prompt. */
export function translationHash(r: { comment: string; focusItem: string | null }): string {
  return hashInput({ c: r.comment, f: r.focusItem, prompt: promptFingerprint(TRANSLATE_SYSTEM, TranslationSchema) });
}

export async function translateReviews(input: {
  reviews: Review[];
  language: LanguageCode;
  cached: Map<string, TranslatedText>;
  save: (reviewId: string, inputHash: string, value: TranslatedText, model: string) => Promise<void>;
  hashFor: (review: Review) => string;
}): Promise<AiResult<Record<string, TranslatedText>>> {
  const out: Record<string, TranslatedText> = {};
  const missing: Review[] = [];
  for (const r of input.reviews) {
    const hit = input.cached.get(r.id);
    if (hit) out[r.id] = hit;
    else missing.push(r);
  }
  if (missing.length === 0) return { ok: true, data: out, model: "cache", cached: true, generatedAt: new Date().toISOString() };

  const refs = new Map(missing.map((r, i) => [`r${i + 1}`, r]));
  const result = await generateStructured({
    feature: "translate",
    system: TRANSLATE_SYSTEM,
    task: `Translate every item into ${languageName(input.language)}.`,
    data: { items: [...refs].map(([ref, r]) => ({ ref, comment: r.comment, focusItem: r.focusItem })) },
    schema: TranslationSchema,
    temperature: 0.1,
    timeoutMs: 40_000,
  });
  if (!result.ok) return result;

  const returned = new Map(result.data.items.map((i) => [i.ref, i]));
  for (const [ref, review] of refs) {
    const item = returned.get(ref);
    if (!item || !item.comment.trim()) return aiFailure("invalid_output");
    const value = { comment: item.comment, focusItem: review.focusItem ? item.focusItem : null };
    out[review.id] = value;
    await input.save(review.id, input.hashFor(review), value, result.model).catch(() => undefined);
  }
  return { ...result, data: out };
}
