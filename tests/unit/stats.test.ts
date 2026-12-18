import { describe, expect, it } from "vitest";
import { classifyTrend, employeeTrend, shortName, teamStats } from "@/lib/stats";
import { person, review } from "../support/factories";

describe("classifyTrend", () => {
  it("flags a sustained decline: never rising, falling in 2+ steps", () => {
    expect(classifyTrend([4, 4, 4, 3, 3, 2])).toEqual({ direction: "declining", change: -2, from: 4, span: 6 }); // Kavya's teamwork
  });
  it("starts the trend where the one-way run begins", () => {
    expect(classifyTrend([3, 5, 4, 4, 3])).toEqual({ direction: "declining", change: -2, from: 5, span: 4 });
  });
  it("does not call a single bad month a trend", () => {
    expect(classifyTrend([4, 4, 4, 2]).direction).toBe("steady"); // festival-peak dip
    expect(classifyTrend([4, 4, 4, 4, 5]).direction).toBe("steady");
  });
  it("flags a sustained improvement", () => {
    expect(classifyTrend([2, 2, 3, 3, 4, 4])).toMatchObject({ direction: "improving", change: 2, from: 2 }); // Rohan's attendance
  });
  it("treats a zig-zag as steady", () => {
    expect(classifyTrend([4, 3, 4, 3]).direction).toBe("steady");
  });
  it("only looks at the last 6 reviews", () => {
    expect(classifyTrend([5, 4, 3, 3, 3, 3, 3, 3]).direction).toBe("steady");
  });
  it("needs at least 3 points", () => {
    expect(classifyTrend([5, 2]).direction).toBe("insufficient");
    expect(classifyTrend([]).direction).toBe("insufficient");
  });
});

describe("employeeTrend", () => {
  it("computes latest, delta and averages regardless of input order", () => {
    const p = person();
    const reviews = [review(p.id, "2026-09", [4, 3, 4]), review(p.id, "2026-07", [4, 2, 4]), review(p.id, "2026-08", [4, 2, 4])];
    const t = employeeTrend(reviews);
    expect(t.latestPeriod).toBe("2026-09");
    expect(t.dimensions.attendance).toMatchObject({ latest: 3, previous: 2, delta: 1 });
    expect(t.averages.attendance).toBe(2.3);
    expect(t.reviewCount).toBe(3);
  });

  it("handles no reviews", () => {
    const t = employeeTrend([]);
    expect(t.latestPeriod).toBeNull();
    expect(t.dimensions.teamwork.latest).toBeNull();
  });
});

describe("shortName", () => {
  it("abbreviates the surname", () => {
    expect(shortName("Kavya Nair")).toBe("Kavya N.");
    expect(shortName("  Zoya   Mirza ")).toBe("Zoya M.");
    expect(shortName("Madonna")).toBe("Madonna");
  });
});

describe("teamStats", () => {
  const kavya = person({ fullName: "Kavya Nair" });
  const imran = person({ fullName: "Imran Shaikh" });
  const zoya = person({ fullName: "Zoya Mirza" });
  const team = [kavya, imran, zoya];
  const reviews = [
    review(kavya.id, "2026-08", [5, 5, 4]),
    review(kavya.id, "2026-09", [5, 5, 3]),
    review(kavya.id, "2026-10", [4, 5, 3]),
    review(kavya.id, "2026-11", [4, 5, 2]),
    review(imran.id, "2026-10", [4, 4, 4]),
    review(imran.id, "2026-11", [4, 2, 4]),
    review(zoya.id, "2026-11", [4, 4, 4]),
  ];

  it("counts coverage and pending people", () => {
    const s = teamStats(team, reviews, "2026-11");
    expect(s.teamSize).toBe(3);
    expect(s.reviewedCount).toBe(3);
    expect(s.pending).toEqual([]);
    const dec = teamStats(team, reviews, "2026-12");
    expect(dec.reviewedCount).toBe(0);
    expect(dec.pending).toEqual(["Kavya N.", "Imran S.", "Zoya M."]);
  });

  it("compares like for like (only people reviewed both months)", () => {
    const s = teamStats(team, reviews, "2026-11");
    // Zoya has no October review, so only Kavya and Imran are compared.
    expect(s.comparedPeople).toBe(2);
    // Attendance: Oct (5+4)/2 = 4.5 -> Nov (5+2)/2 = 3.5
    expect(s.averages.attendance).toMatchObject({ previousSamePeople: 4.5, delta: -1 });
    expect(s.averages.attendance.current).toBe(3.7); // (5+2+4)/3
    expect(s.teamShifts).toContainEqual({ dimension: "attendance", delta: -1, peopleDown: 1, peopleUp: 0, compared: 2 });
  });

  it("finds sustained declines, sharp drops and low scores", () => {
    const s = teamStats(team, reviews, "2026-11");
    expect(s.sustainedDeclines).toContainEqual({ name: "Kavya N.", dimension: "teamwork", from: 4, to: 2, months: 4 });
    expect(s.sharpDrops).toContainEqual({ name: "Imran S.", dimension: "attendance", from: 4, to: 2 });
    expect(s.lowScores).toEqual(
      expect.arrayContaining([
        { name: "Kavya N.", dimension: "teamwork", score: 2 },
        { name: "Imran S.", dimension: "attendance", score: 2 },
      ]),
    );
  });

  it("still surfaces last month's trends while the current month is unreviewed", () => {
    const s = teamStats(team, reviews, "2026-12");
    expect(s.sustainedDeclines.map((d) => d.name)).toContain("Kavya N.");
    expect(s.averages.teamwork.current).toBeNull();
  });

  it("builds monthly averages up to the selected month", () => {
    const s = teamStats(team, reviews, "2026-10");
    expect(s.monthlyAverages.map((m) => m.period)).toEqual(["2026-08", "2026-09", "2026-10"]);
    expect(s.monthlyAverages.at(-1)).toMatchObject({ period: "2026-10", reviewed: 2, attendance: 4.5 });
  });

  it("ignores reviews of people outside the team", () => {
    const outsider = person({ fullName: "Out Sider" });
    const s = teamStats(team, [...reviews, review(outsider.id, "2026-11", [1, 1, 1])], "2026-11");
    expect(s.lowScores.map((l) => l.name)).not.toContain("Out S.");
    expect(s.reviewedCount).toBe(3);
  });
});
