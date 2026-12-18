import "server-only";
import type { z } from "zod";
import { getCachedInsight, saveInsight } from "@db/queries/insights";
import type { AiInsightKind } from "@db/types";
import type { AiResult } from "./gemini";

/**
 * Return a cached AI result for this exact input, or generate and cache it.
 * Cache problems never block the feature: on a DB error we just regenerate.
 */
export async function cachedGenerate<S extends z.ZodType>(
  key: { kind: AiInsightKind; subjectKey: string; inputHash: string },
  schema: S,
  generate: () => Promise<AiResult<z.infer<S>>>,
): Promise<AiResult<z.infer<S>>> {
  try {
    const hit = await getCachedInsight<unknown>(key.kind, key.subjectKey, key.inputHash);
    if (hit) {
      const parsed = schema.safeParse(hit.content);
      if (parsed.success) {
        return { ok: true, data: parsed.data, model: hit.model, cached: true, generatedAt: hit.createdAt };
      }
    }
  } catch (error) {
    console.warn(`[ai-cache] read failed for ${key.kind}`, error instanceof Error ? error.message : error);
  }

  const result = await generate();
  if (result.ok) {
    try {
      await saveInsight(key.kind, key.subjectKey, key.inputHash, result.data, result.model);
    } catch (error) {
      console.warn(`[ai-cache] write failed for ${key.kind}`, error instanceof Error ? error.message : error);
    }
  }
  return result;
}
