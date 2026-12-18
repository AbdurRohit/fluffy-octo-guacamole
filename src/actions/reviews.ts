"use server";

import { revalidatePath } from "next/cache";
import { deleteInsight, getCachedInsights, saveInsight } from "@db/queries/insights";
import { getReview, listReviewsForEmployee, saveReview } from "@db/queries/reviews";
import { getTeamMember } from "@db/queries/users";
import type { AiResult } from "@/ai/gemini";
import { aiFailure } from "@/ai/gemini";
import { checkReview, draftReview, translateReviews, translationHash, type TranslatedText } from "@/ai/features";
import type { Draft, ReviewCheck } from "@/ai/schemas";
import { assertRole, AuthError } from "@/lib/auth";
import { isReviewablePeriod, REVIEW_WINDOW_MONTHS } from "@/lib/period";
import { rateLimit } from "@/lib/rate-limit";
import { CheckInput, DraftInput, fieldErrors, LanguageInput, ReviewInput } from "@/lib/validation";

type Rejection = { ok: false; reason: "forbidden" | "invalid_input"; message: string; fieldErrors?: Record<string, string> };
export type ActionAiResult<T> = AiResult<T> | Rejection;

const FORBIDDEN: Rejection = { ok: false, reason: "forbidden", message: "You are not allowed to do that. Please sign in again." };

async function managerAndEmployee(employeeId: string) {
  const manager = await assertRole("manager");
  const employee = await getTeamMember(manager.id, employeeId);
  if (!employee) throw new AuthError("Employee is not on your team");
  return { manager, employee };
}

function aiBudget(userId: string): boolean {
  return rateLimit(`ai:${userId}`, 30, 60_000).ok;
}

// ---------------------------------------------------------------------------
// Save (create or update) a monthly review
// ---------------------------------------------------------------------------

export type SaveReviewResult = { ok: true; reviewId: string; updated: boolean } | Rejection | { ok: false; reason: "error"; message: string };

export async function saveReviewAction(raw: unknown): Promise<SaveReviewResult> {
  const parsed = ReviewInput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, reason: "invalid_input", message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const input = parsed.data;
  if (!isReviewablePeriod(input.period)) {
    return {
      ok: false,
      reason: "invalid_input",
      message: `Reviews can only be written for the current month or the ${REVIEW_WINDOW_MONTHS - 1} months before it.`,
    };
  }
  try {
    const { manager, employee } = await managerAndEmployee(input.employeeId);
    const existing = (await getReview(employee.id, input.period)) !== null;
    const review = await saveReview({ ...input, managerId: manager.id, employeeId: employee.id });
    revalidatePath("/manager", "layout");
    revalidatePath("/employee");
    return { ok: true, reviewId: review.id, updated: existing };
  } catch (error) {
    if (error instanceof AuthError) return FORBIDDEN;
    console.error("[saveReview]", error);
    return { ok: false, reason: "error", message: "Could not save the review. Please try again." };
  }
}

// ---------------------------------------------------------------------------
// AI: draft from notes
// ---------------------------------------------------------------------------

export async function draftReviewAction(raw: unknown): Promise<ActionAiResult<Draft>> {
  const parsed = DraftInput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, reason: "invalid_input", message: "Set all three scores before drafting.", fieldErrors: fieldErrors(parsed.error) };
  }
  try {
    const { manager, employee } = await managerAndEmployee(parsed.data.employeeId);
    if (!aiBudget(manager.id)) return aiFailure("busy");
    const history = await listReviewsForEmployee(employee.id);
    return await draftReview({ employee, period: parsed.data.period, scores: parsed.data.scores, notes: parsed.data.notes, history });
  } catch (error) {
    if (error instanceof AuthError) return FORBIDDEN;
    console.error("[draftReview]", error);
    return aiFailure("unavailable");
  }
}

// ---------------------------------------------------------------------------
// AI: pre-submit check
// ---------------------------------------------------------------------------

export async function checkReviewAction(raw: unknown): Promise<ActionAiResult<ReviewCheck>> {
  const parsed = CheckInput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, reason: "invalid_input", message: "Complete the scores and comment first.", fieldErrors: fieldErrors(parsed.error) };
  }
  try {
    const { manager, employee } = await managerAndEmployee(parsed.data.employeeId);
    if (!aiBudget(manager.id)) return aiFailure("busy");
    const history = await listReviewsForEmployee(employee.id);
    const lastFocusItem = history.find((r) => r.period < parsed.data.period)?.focusItem ?? null;
    return await checkReview({
      employee,
      scores: parsed.data.scores,
      comment: parsed.data.comment,
      focusItem: parsed.data.focusItem,
      lastFocusItem,
    });
  } catch (error) {
    if (error instanceof AuthError) return FORBIDDEN;
    console.error("[checkReview]", error);
    return aiFailure("unavailable");
  }
}

// ---------------------------------------------------------------------------
// AI: regenerate the team pulse (drops the cached one)
// ---------------------------------------------------------------------------

export async function regenerateTeamPulseAction(period: string): Promise<{ ok: boolean }> {
  try {
    const manager = await assertRole("manager");
    if (!isReviewablePeriod(period)) return { ok: false };
    if (!aiBudget(manager.id)) return { ok: false };
    await deleteInsight("team_pulse", `${manager.id}:${period}`);
    revalidatePath("/manager");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

// ---------------------------------------------------------------------------
// AI: translate the employee's own feedback
// ---------------------------------------------------------------------------

export async function translateMyReviewsAction(language: unknown): Promise<ActionAiResult<Record<string, TranslatedText>>> {
  const lang = LanguageInput.safeParse(language);
  if (!lang.success || lang.data === "en") return { ok: false, reason: "invalid_input", message: "Choose a language." };
  try {
    const employee = await assertRole("employee");
    if (!rateLimit(`translate:${employee.id}`, 10, 60_000).ok) return aiFailure("busy");
    const reviews = await listReviewsForEmployee(employee.id);
    const hashFor = translationHash;
    const subject = (reviewId: string) => `${reviewId}:${lang.data}`;

    const cachedBySubject = await getCachedInsights<TranslatedText>(
      "translation",
      reviews.map((r) => ({ subjectKey: subject(r.id), inputHash: hashFor(r) })),
    ).catch(() => new Map());
    const cached = new Map<string, TranslatedText>();
    for (const r of reviews) {
      const hit = cachedBySubject.get(subject(r.id));
      if (hit) cached.set(r.id, hit.content);
    }

    return await translateReviews({
      reviews,
      language: lang.data,
      cached,
      hashFor,
      save: (reviewId, inputHash, value, model) => saveInsight("translation", subject(reviewId), inputHash, value, model),
    });
  } catch (error) {
    if (error instanceof AuthError) return FORBIDDEN;
    console.error("[translate]", error);
    return aiFailure("unavailable");
  }
}
