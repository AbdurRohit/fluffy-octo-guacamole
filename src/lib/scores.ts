import type { Scores } from "@db/queries/mappers";

export type DimensionKey = keyof Scores;

export const DIMENSIONS: { key: DimensionKey; label: string; short: string; help: string }[] = [
  {
    key: "outputQuality",
    label: "Output Quality",
    short: "Output",
    help: "Accuracy and standard of the work: errors, rework, audit results.",
  },
  {
    key: "attendance",
    label: "Attendance",
    short: "Attendance",
    help: "Punctuality, planned vs. unplanned leave, shift reliability.",
  },
  {
    key: "teamwork",
    label: "Teamwork",
    short: "Teamwork",
    help: "Handovers, communication, helping colleagues, attitude in the team.",
  },
];

export const DIMENSION_LABEL: Record<DimensionKey, string> = {
  outputQuality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};

export const SCORE_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Needs improvement",
  3: "Meets expectations",
  4: "Strong",
  5: "Outstanding",
};

export function overallScore(scores: Scores): number {
  return Math.round(((scores.outputQuality + scores.attendance + scores.teamwork) / 3) * 100) / 100;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Traffic-light tone for a 1-5 score (used by chips and charts). */
export function scoreTone(score: number): "success" | "info" | "warning" | "error" {
  if (score >= 4.5) return "success";
  if (score >= 3.5) return "info";
  if (score >= 2.5) return "warning";
  return "error";
}
