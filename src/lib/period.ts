// Month ("period") helpers. A period is a "YYYY-MM" string.
// "Current month" is evaluated in India time, where the team works, so a
// manager reviewing late on the 31st doesn't land in the wrong month.

export const APP_TIME_ZONE = "Asia/Kolkata";
const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isPeriod(value: unknown): value is string {
  return typeof value === "string" && PERIOD_RE.test(value);
}

export function currentPeriod(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE, year: "numeric", month: "2-digit" }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")!.value;
  const month = parts.find((p) => p.type === "month")!.value;
  return `${year}-${month}`;
}

export function shiftPeriod(period: string, months: number): string {
  const [y, m] = period.split("-").map(Number) as [number, number];
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** Most recent first: [current, current-1, ...]. */
export function recentPeriods(count: number, from: string = currentPeriod()): string[] {
  return Array.from({ length: count }, (_, i) => shiftPeriod(from, -i));
}

/** "December 2026" (long), "Dec 2026" (short) or "Dec" (month). */
export function formatPeriod(period: string, style: "short" | "long" | "month" = "long"): string {
  const [y, m] = period.split("-").map(Number) as [number, number];
  const options: Intl.DateTimeFormatOptions =
    style === "month" ? { month: "short", timeZone: "UTC" } : { month: style, year: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat("en-IN", options).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

/** How far back a manager may create or edit a review. */
export const REVIEW_WINDOW_MONTHS = 12;

export function isReviewablePeriod(period: string, now: Date = new Date()): boolean {
  if (!isPeriod(period)) return false;
  const current = currentPeriod(now);
  return period <= current && period >= shiftPeriod(current, -(REVIEW_WINDOW_MONTHS - 1));
}
