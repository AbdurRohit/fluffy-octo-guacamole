// Resets the demo data: wipes all rows, then inserts the manager, 20 employees
// and their review history. Usage: npm run db:seed
//
// Uses the secret key through supabase-js (no direct Postgres connection).
import { createAdminClient } from "../client";
import { buildSeedReviews, DEMO_MANAGER, SEED_EMPLOYEES } from "./data";

const NIL_UUID = "00000000-0000-0000-0000-000000000000";

export async function seed({ quiet = false } = {}) {
  const db = createAdminClient();
  const log = (msg: string) => !quiet && console.log(msg);

  // Children first (FKs). supabase-js requires a filter on delete.
  for (const table of ["ai_insights", "reviews", "app_users"] as const) {
    const { error } = await db.from(table).delete().neq("id", NIL_UUID);
    if (error) throw new Error(`Clearing ${table} failed: ${error.message}`);
  }
  log("Cleared existing data");

  const { data: manager, error: managerError } = await db
    .from("app_users")
    .insert({ ...DEMO_MANAGER, role: "manager" })
    .select("id")
    .single();
  if (managerError) throw new Error(`Inserting manager failed: ${managerError.message}`);

  const { data: employees, error: employeesError } = await db
    .from("app_users")
    .insert(
      SEED_EMPLOYEES.map((e) => ({
        username: e.username,
        full_name: e.full_name,
        job_title: e.job_title,
        preferred_language: e.preferred_language,
        joined_on: e.joined_on,
        role: "employee" as const,
        manager_id: manager.id,
      })),
    )
    .select("id, username");
  if (employeesError) throw new Error(`Inserting employees failed: ${employeesError.message}`);
  const idByUsername = new Map(employees.map((e) => [e.username, e.id]));
  log(`Inserted 1 manager and ${employees.length} employees`);

  const reviews = buildSeedReviews();
  const { error: reviewsError } = await db.from("reviews").insert(
    reviews.map((r) => ({
      employee_id: idByUsername.get(r.username)!,
      manager_id: manager.id,
      period: `${r.period}-01`,
      output_quality: r.scores[0],
      attendance: r.scores[1],
      teamwork: r.scores[2],
      comment: r.comment,
      focus_item: r.focus_item,
    })),
  );
  if (reviewsError) throw new Error(`Inserting reviews failed: ${reviewsError.message}`);
  log(`Inserted ${reviews.length} reviews`);

  return { managerId: manager.id, idByUsername };
}

// Run directly (npm run db:seed), but not when imported by tests.
const isDirectRun = process.argv[1]?.replace(/\\/g, "/").endsWith("supabase/seed/run.ts");
if (isDirectRun) {
  seed()
    .then(() => console.log("Seed complete"))
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
