// Row <-> domain mapping. The app only ever sees these domain types.
import type { AiCheckStatus, AppRole, AppUserRow, LanguageCode, ReviewRow } from "../types";

export type { AiCheckStatus, AppRole, LanguageCode };

/** A month in "YYYY-MM" form, e.g. "2026-12". */
export type Period = string;

export type Person = {
  id: string;
  username: string;
  fullName: string;
  firstName: string;
  jobTitle: string;
  role: AppRole;
  preferredLanguage: LanguageCode;
  managerId: string | null;
  joinedOn: string;
};

export type Scores = {
  outputQuality: number;
  attendance: number;
  teamwork: number;
};

export type Review = {
  id: string;
  employeeId: string;
  managerId: string;
  period: Period;
  scores: Scores;
  overall: number;
  comment: string;
  focusItem: string | null;
  aiAssisted: boolean;
  aiCheck: AiCheckStatus;
  createdAt: string;
  updatedAt: string;
};

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function periodToDate(period: Period): string {
  if (!PERIOD_RE.test(period)) throw new Error(`Invalid period "${period}", expected YYYY-MM`);
  return `${period}-01`;
}

export function dateToPeriod(date: string): Period {
  return date.slice(0, 7);
}

export function toPerson(row: AppUserRow): Person {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    firstName: row.full_name.trim().split(/\s+/)[0] ?? row.full_name,
    jobTitle: row.job_title,
    role: row.role,
    preferredLanguage: row.preferred_language,
    managerId: row.manager_id,
    joinedOn: row.joined_on,
  };
}

export function toReview(row: ReviewRow): Review {
  return {
    id: row.id,
    employeeId: row.employee_id,
    managerId: row.manager_id,
    period: dateToPeriod(row.period),
    scores: {
      outputQuality: row.output_quality,
      attendance: row.attendance,
      teamwork: row.teamwork,
    },
    overall: Number(row.overall),
    comment: row.comment,
    focusItem: row.focus_item,
    aiAssisted: row.ai_assisted,
    aiCheck: row.ai_check,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
