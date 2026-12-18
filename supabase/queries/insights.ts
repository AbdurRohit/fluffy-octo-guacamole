import "server-only";
import { db, fail } from "../client";
import type { AiInsightKind, Json } from "../types";

export type CachedInsight<T> = { content: T; model: string; createdAt: string };

export async function getCachedInsight<T>(
  kind: AiInsightKind,
  subjectKey: string,
  inputHash: string,
): Promise<CachedInsight<T> | null> {
  const { data, error } = await db()
    .from("ai_insights")
    .select("content, model, created_at")
    .eq("kind", kind)
    .eq("subject_key", subjectKey)
    .eq("input_hash", inputHash)
    .maybeSingle();
  if (error) fail("getCachedInsight", error);
  return data ? { content: data.content as T, model: data.model, createdAt: data.created_at } : null;
}

/** Many cached entries of one kind at once, e.g. translations for a timeline. */
export async function getCachedInsights<T>(
  kind: AiInsightKind,
  keys: { subjectKey: string; inputHash: string }[],
): Promise<Map<string, CachedInsight<T>>> {
  const result = new Map<string, CachedInsight<T>>();
  if (keys.length === 0) return result;
  const { data, error } = await db()
    .from("ai_insights")
    .select("subject_key, input_hash, content, model, created_at")
    .eq("kind", kind)
    .in(
      "subject_key",
      keys.map((k) => k.subjectKey),
    );
  if (error) fail("getCachedInsights", error);
  const wanted = new Map(keys.map((k) => [k.subjectKey, k.inputHash]));
  for (const row of data ?? []) {
    if (wanted.get(row.subject_key) === row.input_hash) {
      result.set(row.subject_key, { content: row.content as T, model: row.model, createdAt: row.created_at });
    }
  }
  return result;
}

export async function saveInsight(
  kind: AiInsightKind,
  subjectKey: string,
  inputHash: string,
  content: unknown,
  model: string,
): Promise<void> {
  const { error } = await db()
    .from("ai_insights")
    .upsert(
      { kind, subject_key: subjectKey, input_hash: inputHash, content: content as Json, model, created_at: new Date().toISOString() },
      { onConflict: "kind,subject_key,input_hash" },
    );
  if (error) fail("saveInsight", error);
}

/** Drop cached entries so the next request regenerates them ("Regenerate" button). */
export async function deleteInsight(kind: AiInsightKind, subjectKey: string): Promise<void> {
  const { error } = await db().from("ai_insights").delete().eq("kind", kind).eq("subject_key", subjectKey);
  if (error) fail("deleteInsight", error);
}
