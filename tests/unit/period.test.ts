import { describe, expect, it } from "vitest";
import { currentPeriod, formatPeriod, isPeriod, isReviewablePeriod, recentPeriods, shiftPeriod } from "@/lib/period";
import { dateToPeriod, periodToDate } from "@db/queries/mappers";

describe("period helpers", () => {
  it("validates YYYY-MM", () => {
    expect(isPeriod("2026-12")).toBe(true);
    expect(isPeriod("2026-13")).toBe(false);
    expect(isPeriod("2026-1")).toBe(false);
    expect(isPeriod("2026-12-01")).toBe(false);
    expect(isPeriod(202612)).toBe(false);
  });

  it("shifts across year boundaries", () => {
    expect(shiftPeriod("2026-01", -1)).toBe("2025-12");
    expect(shiftPeriod("2026-12", 1)).toBe("2027-01");
    expect(shiftPeriod("2026-06", -18)).toBe("2024-12");
  });

  it("lists recent periods newest first", () => {
    expect(recentPeriods(3, "2026-02")).toEqual(["2026-02", "2026-01", "2025-12"]);
  });

  it("uses India time for the current month", () => {
    // 31 Dec 2026, 20:00 UTC is already 1 Jan 2027 in India.
    expect(currentPeriod(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01");
    expect(currentPeriod(new Date("2026-12-31T10:00:00Z"))).toBe("2026-12");
  });

  it("only allows the current month and the 11 before it", () => {
    const now = new Date("2026-12-18T06:00:00Z");
    expect(isReviewablePeriod("2026-12", now)).toBe(true);
    expect(isReviewablePeriod("2026-01", now)).toBe(true);
    expect(isReviewablePeriod("2025-12", now)).toBe(false);
    expect(isReviewablePeriod("2027-01", now)).toBe(false);
    expect(isReviewablePeriod("garbage", now)).toBe(false);
  });

  it("formats for display", () => {
    expect(formatPeriod("2026-12")).toBe("December 2026");
    expect(formatPeriod("2026-06", "short")).toBe("Jun 2026");
  });

  it("maps to and from database dates", () => {
    expect(periodToDate("2026-12")).toBe("2026-12-01");
    expect(dateToPeriod("2026-12-01")).toBe("2026-12");
    expect(() => periodToDate("2026-12-01")).toThrow();
  });
});
