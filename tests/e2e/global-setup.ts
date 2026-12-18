// Used as both globalSetup and globalTeardown: reset the demo data.
import { config as loadEnv } from "dotenv";
import { seed } from "../../supabase/seed/run";

export default async function resetDatabase() {
  loadEnv({ path: ".env", quiet: true });
  await seed({ quiet: true });
}
