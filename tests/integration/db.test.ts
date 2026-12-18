// Runs against the real Supabase project. Reseeds before and after.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAdminClient } from "@db/client";
import { deleteInsight, getCachedInsight, getCachedInsights, saveInsight } from "@db/queries/insights";
import { getReview, listReviewsForEmployee, listReviewsForEmployees, saveReview } from "@db/queries/reviews";
import { findUserByUsername, getTeamMember, listDemoAccounts, listTeam } from "@db/queries/users";
import { seed } from "@db/seed/run";
import type { Database } from "@db/types";

const hasDb = Boolean(process.env.SUPABASE_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);

describe.skipIf(!hasDb)("database (live Supabase)", () => {
  let managerId: string;
  let ids: Map<string, string>;

  beforeAll(async () => {
    const result = await seed({ quiet: true });
    managerId = result.managerId;
    ids = result.idByUsername;
  });

  afterAll(async () => {
    await seed({ quiet: true }); // leave clean demo data behind
  });

  describe("public (publishable) key is locked out", () => {
    const anon = () =>
      createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
        auth: { persistSession: false },
      });

    it.each(["reviews", "app_users", "ai_insights"] as const)("cannot read %s", async (table) => {
      const { data, error } = await anon().from(table).select("*").limit(1);
      expect(data ?? []).toEqual([]);
      expect(error?.code).toBe("42501"); // permission denied
    });

    it("cannot write reviews", async () => {
      const { error } = await anon()
        .from("reviews")
        .insert({ employee_id: ids.get("kavya")!, manager_id: managerId, period: "2026-12-01", output_quality: 5, attendance: 5, teamwork: 5, comment: "Injected via the public API key." });
      expect(error?.code).toBe("42501");
    });
  });

  describe("constraints", () => {
    const admin = () => createAdminClient();
    const base = () => ({
      employee_id: ids.get("kavya")!,
      manager_id: managerId,
      period: "2025-01-01",
      output_quality: 3,
      attendance: 3,
      teamwork: 3,
      comment: "A valid comment that is long enough.",
    });

    it.each([
      ["score above 5", { output_quality: 6 }, "23514"],
      ["score below 1", { teamwork: 0 }, "23514"],
      ["period not first of month", { period: "2025-01-15" }, "23514"],
      ["comment too short", { comment: "short" }, "23514"],
    ])("rejects %s", async (_, patch, code) => {
      const { error } = await admin().from("reviews").insert({ ...base(), ...patch });
      expect(error?.code).toBe(code);
    });

    it("rejects a manager reviewing themself", async () => {
      const { error } = await admin().from("reviews").insert({ ...base(), employee_id: managerId });
      expect(error?.code).toBe("23514");
    });

    it("allows only one review per employee per month", async () => {
      const { error } = await admin().from("reviews").insert({ ...base(), period: "2026-11-01" });
      expect(error?.code).toBe("23505");
    });

    it("computes overall in the database", async () => {
      const { data } = await admin().from("reviews").select("overall, output_quality, attendance, teamwork").eq("employee_id", ids.get("rohan")!).eq("period", "2026-06-01").single();
      expect(Number(data!.overall)).toBeCloseTo((data!.output_quality + data!.attendance + data!.teamwork) / 3, 2);
    });
  });

  describe("queries", () => {
    it("loads the seeded team", async () => {
      expect((await listTeam(managerId)).length).toBe(20);
      const accounts = await listDemoAccounts();
      expect(accounts[0]).toMatchObject({ role: "manager", username: "meera" });
      expect(accounts).toHaveLength(21);
    });

    it("finds users case-insensitively", async () => {
      expect((await findUserByUsername("  MEERA "))?.role).toBe("manager");
      expect(await findUserByUsername("nobody")).toBeNull();
    });

    it("scopes team members to their manager", async () => {
      const kavya = ids.get("kavya")!;
      expect((await getTeamMember(managerId, kavya))?.fullName).toBe("Kavya Nair");
      expect(await getTeamMember(kavya, kavya)).toBeNull(); // an employee is not a manager
      expect(await getTeamMember(managerId, managerId)).toBeNull(); // manager is not their own report
    });

    it("returns reviews newest first, with domain mapping", async () => {
      const reviews = await listReviewsForEmployee(ids.get("rohan")!);
      expect(reviews.map((r) => r.period)).toEqual(["2026-11", "2026-10", "2026-09", "2026-08", "2026-07", "2026-06"]);
      expect(reviews[0]!.scores).toEqual({ outputQuality: 4, attendance: 4, teamwork: 5 });
      const all = await listReviewsForEmployees([...ids.values()]);
      expect(all).toHaveLength(126);
    });

    it("upserts one row per month and keeps created_at", async () => {
      const employeeId = ids.get("kavya")!;
      expect(await getReview(employeeId, "2026-12")).toBeNull();
      const input = {
        employeeId,
        managerId,
        period: "2026-12",
        scores: { outputQuality: 4, attendance: 5, teamwork: 2 },
        comment: "First version of the December review.",
        focusItem: "Attend every huddle.",
        aiAssisted: true,
        aiCheck: "passed" as const,
      };
      const first = await saveReview(input);
      await new Promise((r) => setTimeout(r, 1100));
      const second = await saveReview({ ...input, scores: { ...input.scores, teamwork: 3 }, comment: "Second version of the December review.", aiCheck: "overridden" });
      expect(second.id).toBe(first.id);
      expect(second.scores.teamwork).toBe(3);
      expect(second.aiCheck).toBe("overridden");
      expect(second.createdAt).toBe(first.createdAt);
      expect(new Date(second.updatedAt).getTime()).toBeGreaterThan(new Date(first.updatedAt).getTime());
      expect((await listReviewsForEmployee(employeeId)).filter((r) => r.period === "2026-12")).toHaveLength(1);
    });

    it("caches AI insights by input hash", async () => {
      await saveInsight("summary", "subject-1", "hash-a", { overview: "A" }, "model-x");
      await saveInsight("summary", "subject-1", "hash-a", { overview: "A2" }, "model-y"); // upsert
      expect(await getCachedInsight("summary", "subject-1", "hash-a")).toMatchObject({ content: { overview: "A2" }, model: "model-y" });
      expect(await getCachedInsight("summary", "subject-1", "hash-b")).toBeNull();
      await saveInsight("translation", "rev-1:hi", "h1", { comment: "x" }, "m");
      await saveInsight("translation", "rev-2:hi", "old", { comment: "y" }, "m");
      const many = await getCachedInsights("translation", [
        { subjectKey: "rev-1:hi", inputHash: "h1" },
        { subjectKey: "rev-2:hi", inputHash: "new" }, // stale hash must not match
      ]);
      expect([...many.keys()]).toEqual(["rev-1:hi"]);
      await deleteInsight("summary", "subject-1");
      expect(await getCachedInsight("summary", "subject-1", "hash-a")).toBeNull();
    });
  });
});
