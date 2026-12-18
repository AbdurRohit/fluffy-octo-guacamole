// Pure, deterministic statistics. These produce every number the AI is
// allowed to talk about: the AI explains the numbers, it never computes them.
import type { Person, Review } from "@db/queries/mappers";
import { shiftPeriod } from "./period";
import { DIMENSIONS, round1, type DimensionKey } from "./scores";

export type TrendDirection = "improving" | "declining" | "steady" | "insufficient";

export type DimensionTrend = {
  dimension: DimensionKey;
  latest: number | null;
  previous: number | null;
  /** latest - previous */
  delta: number | null;
  /** Change across the trend (or across recent reviews when steady). */
  windowChange: number | null;
  direction: TrendDirection;
};

export type EmployeeTrend = {
  reviewCount: number;
  latestPeriod: string | null;
  overallLatest: number | null;
  overallPrevious: number | null;
  dimensions: Record<DimensionKey, DimensionTrend>;
  averages: Record<DimensionKey, number | null>;
};

/** How many recent reviews a trend may span. */
const TREND_WINDOW = 6;

function sortOldestFirst(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => a.period.localeCompare(b.period));
}

export type TrendResult = {
  direction: TrendDirection;
  /** Latest minus the start of the trend (null with < 2 points). */
  change: number | null;
  /** Score where the trend started, and how many reviews it spans. */
  from: number | null;
  span: number;
};

/** Longest run ending at the latest value that only moves one way. */
function trailingRun(values: number[], down: boolean): number[] {
  let start = values.length - 1;
  while (start > 0) {
    const prev = values[start - 1]!;
    const cur = values[start]!;
    if (down ? cur <= prev : cur >= prev) start--;
    else break;
  }
  return values.slice(start);
}

/**
 * A *sustained* decline: the most recent scores never go up, and fell in at
 * least two separate steps (e.g. 4,4,3,3,2). A single bad month (4,4,4,2) is
 * not a trend; it is reported separately as a sharp drop. "Improving" mirrors it.
 */
export function classifyTrend(values: number[]): TrendResult {
  const window = values.slice(-TREND_WINDOW);
  if (window.length < 3) {
    return { direction: "insufficient", change: window.length >= 2 ? window.at(-1)! - window[0]! : null, from: window[0] ?? null, span: window.length };
  }
  for (const down of [true, false]) {
    const run = trailingRun(window, down);
    const steps = run.filter((v, i) => i > 0 && v !== run[i - 1]).length;
    const change = run.at(-1)! - run[0]!;
    if (steps >= 2 && Math.abs(change) >= 1) {
      return { direction: down ? "declining" : "improving", change, from: run[0]!, span: run.length };
    }
  }
  return { direction: "steady", change: window.at(-1)! - window[0]!, from: window[0]!, span: window.length };
}

export function employeeTrend(reviews: Review[]): EmployeeTrend {
  const ordered = sortOldestFirst(reviews);
  const latest = ordered.at(-1) ?? null;
  const previous = ordered.at(-2) ?? null;

  const dimensions = {} as Record<DimensionKey, DimensionTrend>;
  const averages = {} as Record<DimensionKey, number | null>;
  for (const { key } of DIMENSIONS) {
    const values = ordered.map((r) => r.scores[key]);
    const { direction, change } = classifyTrend(values);
    dimensions[key] = {
      dimension: key,
      latest: latest ? latest.scores[key] : null,
      previous: previous ? previous.scores[key] : null,
      delta: latest && previous ? latest.scores[key] - previous.scores[key] : null,
      windowChange: change,
      direction,
    };
    averages[key] = values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : null;
  }

  return {
    reviewCount: ordered.length,
    latestPeriod: latest?.period ?? null,
    overallLatest: latest ? latest.overall : null,
    overallPrevious: previous ? previous.overall : null,
    dimensions,
    averages,
  };
}

// ---------------------------------------------------------------------------
// Team statistics for one month
// ---------------------------------------------------------------------------

export type TeamStats = {
  period: string;
  previousPeriod: string;
  teamSize: number;
  reviewedCount: number;
  pending: string[];
  /** Averages over people reviewed this month; deltas use the same people last month. */
  averages: Record<DimensionKey, { current: number | null; previousSamePeople: number | null; delta: number | null }>;
  comparedPeople: number;
  /** Dimensions where the like-for-like average moved by >= 0.4. */
  teamShifts: { dimension: DimensionKey; delta: number; peopleDown: number; peopleUp: number; compared: number }[];
  sustainedDeclines: { name: string; dimension: DimensionKey; from: number; to: number; months: number }[];
  sustainedImprovements: { name: string; dimension: DimensionKey; from: number; to: number; months: number }[];
  sharpDrops: { name: string; dimension: DimensionKey; from: number; to: number }[];
  lowScores: { name: string; dimension: DimensionKey; score: number }[];
  topPerformers: { name: string; overall: number }[];
  monthlyAverages: { period: string; outputQuality: number; attendance: number; teamwork: number; reviewed: number }[];
};

const SHIFT_THRESHOLD = 0.4;

/** "Kavya Nair" -> "Kavya N." */
export function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return parts[0] ?? fullName;
  return `${parts[0]} ${parts.at(-1)![0]}.`;
}

function mean(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

export function teamStats(team: Person[], reviews: Review[], period: string): TeamStats {
  const previousPeriod = shiftPeriod(period, -1);
  // "Kavya N." style: clear to the manager, minimal personal data sent to the AI.
  const nameOf = new Map(team.map((p) => [p.id, shortName(p.fullName)]));
  const byEmployee = new Map<string, Review[]>();
  for (const r of reviews) {
    if (!nameOf.has(r.employeeId)) continue;
    const list = byEmployee.get(r.employeeId) ?? [];
    list.push(r);
    byEmployee.set(r.employeeId, list);
  }
  for (const list of byEmployee.values()) list.sort((a, b) => a.period.localeCompare(b.period));

  const current = reviews.filter((r) => r.period === period && nameOf.has(r.employeeId));
  const previousByEmployee = new Map(
    reviews.filter((r) => r.period === previousPeriod && nameOf.has(r.employeeId)).map((r) => [r.employeeId, r]),
  );
  const reviewedIds = new Set(current.map((r) => r.employeeId));
  const matched = current.filter((r) => previousByEmployee.has(r.employeeId));

  const averages = {} as TeamStats["averages"];
  const teamShifts: TeamStats["teamShifts"] = [];
  for (const { key } of DIMENSIONS) {
    const cur = mean(current.map((r) => r.scores[key]));
    const prevSame = mean(matched.map((r) => previousByEmployee.get(r.employeeId)!.scores[key]));
    const curSame = mean(matched.map((r) => r.scores[key]));
    const delta = curSame !== null && prevSame !== null ? round1(curSame - prevSame) : null;
    averages[key] = { current: cur === null ? null : round1(cur), previousSamePeople: prevSame === null ? null : round1(prevSame), delta };
    if (delta !== null && Math.abs(delta) >= SHIFT_THRESHOLD) {
      let peopleDown = 0;
      let peopleUp = 0;
      for (const r of matched) {
        const d = r.scores[key] - previousByEmployee.get(r.employeeId)!.scores[key];
        if (d < 0) peopleDown++;
        if (d > 0) peopleUp++;
      }
      teamShifts.push({ dimension: key, delta, peopleDown, peopleUp, compared: matched.length });
    }
  }

  const sustainedDeclines: TeamStats["sustainedDeclines"] = [];
  const sustainedImprovements: TeamStats["sustainedImprovements"] = [];
  for (const [employeeId, list] of byEmployee) {
    const upTo = list.filter((r) => r.period <= period);
    const last = upTo.at(-1);
    // Only talk about people whose latest review is this month or last month.
    if (!last || last.period < previousPeriod) continue;
    for (const { key } of DIMENSIONS) {
      const values = upTo.map((r) => r.scores[key]);
      const { direction, from, span } = classifyTrend(values);
      const entry = { name: nameOf.get(employeeId)!, dimension: key, from: from!, to: values.at(-1)!, months: span };
      if (direction === "declining") sustainedDeclines.push(entry);
      if (direction === "improving") sustainedImprovements.push(entry);
    }
  }

  const sharpDrops: TeamStats["sharpDrops"] = [];
  const lowScores: TeamStats["lowScores"] = [];
  const topPerformers: TeamStats["topPerformers"] = [];
  for (const r of current) {
    const name = nameOf.get(r.employeeId)!;
    const prev = previousByEmployee.get(r.employeeId);
    for (const { key } of DIMENSIONS) {
      if (prev && prev.scores[key] - r.scores[key] >= 2) {
        sharpDrops.push({ name, dimension: key, from: prev.scores[key], to: r.scores[key] });
      }
      if (r.scores[key] <= 2) lowScores.push({ name, dimension: key, score: r.scores[key] });
    }
    if (r.overall >= 4.67) topPerformers.push({ name, overall: r.overall });
  }

  const periods = [...new Set(reviews.map((r) => r.period))].filter((p) => p <= period).sort();
  const monthlyAverages = periods.map((p) => {
    const rows = reviews.filter((r) => r.period === p && nameOf.has(r.employeeId));
    return {
      period: p,
      outputQuality: round1(mean(rows.map((r) => r.scores.outputQuality)) ?? 0),
      attendance: round1(mean(rows.map((r) => r.scores.attendance)) ?? 0),
      teamwork: round1(mean(rows.map((r) => r.scores.teamwork)) ?? 0),
      reviewed: rows.length,
    };
  });

  return {
    period,
    previousPeriod,
    teamSize: team.length,
    reviewedCount: reviewedIds.size,
    pending: team.filter((p) => !reviewedIds.has(p.id)).map((p) => nameOf.get(p.id)!),
    averages,
    comparedPeople: matched.length,
    teamShifts,
    sustainedDeclines,
    sustainedImprovements,
    sharpDrops,
    lowScores,
    topPerformers: topPerformers.sort((a, b) => b.overall - a.overall),
    monthlyAverages,
  };
}
