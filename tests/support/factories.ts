import type { Person, Review, Scores } from "../../supabase/queries/mappers";

let n = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

export function person(overrides: Partial<Person> = {}): Person {
  const fullName = overrides.fullName ?? "Test Person";
  return {
    id: uuid(),
    username: "test",
    fullName,
    firstName: fullName.split(" ")[0]!,
    jobTitle: "Warehouse Associate",
    role: "employee",
    preferredLanguage: "en",
    managerId: "00000000-0000-4000-8000-999999999999",
    joinedOn: "2024-01-01",
    ...overrides,
  };
}

export function review(employeeId: string, period: string, scores: [number, number, number], overrides: Partial<Review> = {}): Review {
  const s: Scores = { outputQuality: scores[0], attendance: scores[1], teamwork: scores[2] };
  return {
    id: uuid(),
    employeeId,
    managerId: "00000000-0000-4000-8000-999999999999",
    period,
    scores: s,
    overall: Math.round(((s.outputQuality + s.attendance + s.teamwork) / 3) * 100) / 100,
    comment: `Comment for ${period}, long enough to be valid.`,
    focusItem: `Focus for after ${period}`,
    aiAssisted: false,
    aiCheck: "not_run",
    createdAt: `${period}-28T10:00:00Z`,
    updatedAt: `${period}-28T10:00:00Z`,
    ...overrides,
  };
}
