// Applies supabase/migrations/*.sql to the remote project with the Supabase CLI.
// Usage: npm run db:push   (reads SUPABASE_DB_URL from .env)
//
// The CLI is launched through node directly (no shell), so special characters
// in the database password are passed through untouched on every OS.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const dbUrl = process.env.SUPABASE_DB_URL;
if (!dbUrl) {
  console.error(
    "SUPABASE_DB_URL is empty. Add the Session pooler connection string from the Supabase dashboard (Connect > Session pooler) to .env.",
  );
  process.exit(1);
}

const require = createRequire(import.meta.url);
const cli = require.resolve("supabase/dist/supabase.js");
const extra = process.argv.slice(2); // e.g. --dry-run
const result = spawnSync(process.execPath, [cli, "db", "push", `--remote=${dbUrl}`, "--include-all", "--yes", ...extra], {
  stdio: "inherit",
});
process.exit(result.status ?? 1);
