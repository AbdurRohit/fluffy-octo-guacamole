// Turns domain objects into the compact, minimal-PII data the AI sees.
// Pure functions (no I/O) so they are unit tested directly.
import type { Person, Review, Scores } from "@db/queries/mappers";
import { formatPeriod } from "@/lib/period";
import { employeeTrend, type TeamStats } from "@/lib/stats";

const MAX_COMMENT_CHARS = 900;

export function clip(text: string, max = MAX_COMMENT_CHARS): string {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

/** What the AI knows about a person: first name and role, nothing else. */
/**
 * The only facts about a person the AI gets. We do not record gender, so the
 * model is told the pronouns explicitly; otherwise it guesses from the name.
 */
export function personContext(person: Person) {
  return { firstName: person.firstName, jobTitle: person.jobTitle, pronouns: "they/them" };
}

export function reviewContext(r: Review) {
  return {
    period: r.period,
    scores: r.scores,
    comment: clip(r.comment),
    focusItemForNextMonth: r.focusItem,
  };
}

/** Last N reviews before `period`, newest first, plus computed trends. */
export function historyContext(reviews: Review[], period: string, limit = 4) {
  const before = reviews.filter((r) => r.period < period).sort((a, b) => b.period.localeCompare(a.period));
  const trend = employeeTrend(before);
  return {
    recentReviews: before.slice(0, limit).map(reviewContext),
    computedTrends: Object.values(trend.dimensions).map((d) => ({
      dimension: d.dimension,
      latest: d.latest,
      changeSincePreviousReview: d.delta,
      changeOverRecentReviews: d.windowChange,
      direction: d.direction,
    })),
    reviewCount: before.length,
  };
}

export function scoresContext(scores: Scores) {
  return { outputQuality: scores.outputQuality, attendance: scores.attendance, teamwork: scores.teamwork };
}

/** The statistics the team pulse is allowed to talk about. */
export function teamPulseContext(stats: TeamStats) {
  return {
    month: formatPeriod(stats.period),
    previousMonth: formatPeriod(stats.previousPeriod),
    teamSize: stats.teamSize,
    reviewedThisMonth: stats.reviewedCount,
    notYetReviewed: stats.pending.length,
    averagesThisMonth: stats.averages,
    likeForLikeComparedPeople: stats.comparedPeople,
    teamWideShifts: stats.teamShifts,
    sustainedDeclines: stats.sustainedDeclines,
    sustainedImprovements: stats.sustainedImprovements,
    sharpDropsVsLastMonth: stats.sharpDrops,
    lowScoresThisMonth: stats.lowScores,
    topPerformersThisMonth: stats.topPerformers,
  };
}

/** Every number that appears in the statistics (for grounding checks). */
export function numbersIn(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === "number") {
    out.add(String(value));
    out.add(String(Math.abs(value)));
    out.add(value.toFixed(1));
    out.add(Math.abs(value).toFixed(1));
  } else if (Array.isArray(value)) {
    value.forEach((v) => numbersIn(v, out));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((v) => numbersIn(v, out));
  } else if (typeof value === "string") {
    for (const m of value.match(/\d+(?:\.\d+)?/g) ?? []) out.add(m);
  }
  return out;
}

/** Numbers in AI text that do not appear in the source statistics. */
export function ungroundedNumbers(text: string, source: unknown): string[] {
  const allowed = numbersIn(source);
  // Small counting words written as digits (1-5) are always fine: scores, "3 people".
  for (const n of ["1", "2", "3", "4", "5"]) allowed.add(n);
  const found = text.match(/\d+(?:\.\d+)?/g) ?? [];
  return [...new Set(found.filter((n) => !allowed.has(n) && !allowed.has(String(Number(n)))))];
}
