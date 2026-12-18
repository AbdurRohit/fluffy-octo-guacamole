// The one place a Supabase client is created.
//
// Uses the SECRET key, so it must only ever run on the server. The key has no
// NEXT_PUBLIC_ prefix, so Next.js never ships it to the browser; app code also
// can't import this file (ESLint rule) and reaches it only via supabase/queries,
// which are marked server-only.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export type Db = SupabaseClient<Database>;

let cached: Db | null = null;

export function readDbEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
  if (!secretKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY is not set. Add the secret key (sb_secret_...) from Supabase > Project Settings > API Keys to .env",
    );
  }
  return { url, secretKey };
}

export function createAdminClient(): Db {
  const { url, secretKey } = readDbEnv();
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-application-name": "crystal-people-lite" } },
  });
}

/** Shared server-side client (one per process). */
export function db(): Db {
  cached ??= createAdminClient();
  return cached;
}

/** Turn a PostgREST error into a thrown Error with context. */
export function fail(context: string, error: { message: string; code?: string } | null): never {
  const err = new Error(`${context}: ${error?.message ?? "unknown database error"}`);
  (err as Error & { code?: string }).code = error?.code;
  throw err;
}
