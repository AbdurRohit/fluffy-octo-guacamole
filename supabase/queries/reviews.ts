import "server-only";
import { db, fail } from "../client";
import { periodToDate, toReview, type AiCheckStatus, type Period, type Review, type Scores } from "./mappers";

const REVIEW_COLUMNS =
  "id, employee_id, manager_id, period, output_quality, attendance, teamwork, overall, comment, focus_item, ai_assisted, ai_check, created_at, updated_at";

/** Newest first. */
export async function listReviewsForEmployee(employeeId: string): Promise<Review[]> {
  const { data, error } = await db()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("employee_id", employeeId)
    .order("period", { ascending: false });
  if (error) fail("listReviewsForEmployee", error);
  return (data ?? []).map(toReview);
}

/** Every review for the given employees (a manager's team), oldest first. */
export async function listReviewsForEmployees(employeeIds: string[]): Promise<Review[]> {
  if (employeeIds.length === 0) return [];
  const { data, error } = await db()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .in("employee_id", employeeIds)
    .order("period", { ascending: true });
  if (error) fail("listReviewsForEmployees", error);
  return (data ?? []).map(toReview);
}

export async function getReview(employeeId: string, period: Period): Promise<Review | null> {
  const { data, error } = await db()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("employee_id", employeeId)
    .eq("period", periodToDate(period))
    .maybeSingle();
  if (error) fail("getReview", error);
  return data ? toReview(data) : null;
}

export type SaveReviewInput = {
  employeeId: string;
  managerId: string;
  period: Period;
  scores: Scores;
  comment: string;
  focusItem: string | null;
  aiAssisted: boolean;
  aiCheck: AiCheckStatus;
};

/**
 * Insert, or update the existing review for that employee and month.
 * A single upsert statement on the (employee_id, period) unique key, so it is
 * atomic without needing a transaction.
 */
export async function saveReview(input: SaveReviewInput): Promise<Review> {
  const { data, error } = await db()
    .from("reviews")
    .upsert(
      {
        employee_id: input.employeeId,
        manager_id: input.managerId,
        period: periodToDate(input.period),
        output_quality: input.scores.outputQuality,
        attendance: input.scores.attendance,
        teamwork: input.scores.teamwork,
        comment: input.comment,
        focus_item: input.focusItem,
        ai_assisted: input.aiAssisted,
        ai_check: input.aiCheck,
      },
      { onConflict: "employee_id,period" },
    )
    .select(REVIEW_COLUMNS)
    .single();
  if (error) fail("saveReview", error);
  return toReview(data);
}

/** Reviews of specific ids, restricted to one employee (used for translation). */
export async function getReviewsByIdsForEmployee(employeeId: string, reviewIds: string[]): Promise<Review[]> {
  if (reviewIds.length === 0) return [];
  const { data, error } = await db()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("employee_id", employeeId)
    .in("id", reviewIds);
  if (error) fail("getReviewsByIdsForEmployee", error);
  return (data ?? []).map(toReview);
}
