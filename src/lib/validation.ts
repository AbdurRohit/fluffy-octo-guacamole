import { z } from "zod";
import { LANGUAGE_CODES } from "./languages";
import { isPeriod } from "./period";

const score = z.number().int().min(1, "Pick a score from 1 to 5").max(5, "Pick a score from 1 to 5");

export const ScoresInput = z.object({
  outputQuality: score,
  attendance: score,
  teamwork: score,
});

export const periodInput = z.string().refine(isPeriod, "Invalid month");

export const ReviewInput = z.object({
  employeeId: z.uuid(),
  period: periodInput,
  scores: ScoresInput,
  comment: z
    .string()
    .trim()
    .min(20, "Write at least a couple of sentences (20+ characters).")
    .max(4000, "Keep the comment under 4000 characters."),
  focusItem: z
    .string()
    .trim()
    .max(500, "Keep the focus item under 500 characters.")
    .transform((v) => (v ? v : null))
    .nullable(),
  aiAssisted: z.boolean(),
  aiCheck: z.enum(["passed", "overridden", "unavailable", "not_run"]),
});
export type ReviewInputData = z.infer<typeof ReviewInput>;

export const DraftInput = z.object({
  employeeId: z.uuid(),
  period: periodInput,
  scores: ScoresInput,
  notes: z.string().max(2000, "Keep notes under 2000 characters."),
});

export const CheckInput = z.object({
  employeeId: z.uuid(),
  period: periodInput,
  scores: ScoresInput,
  comment: z.string().trim().min(1).max(4000),
  focusItem: z.string().trim().max(500).nullable(),
});

export const LoginInput = z.object({
  username: z.string().trim().toLowerCase().min(1, "Enter your username").max(32),
  password: z.string().min(1, "Enter the password").max(128),
});

export const LanguageInput = z.enum(LANGUAGE_CODES);

/** Field errors keyed by dotted path, for showing next to form fields. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    out[key] ??= issue.message;
  }
  return out;
}
