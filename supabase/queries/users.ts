import "server-only";
import { db, fail } from "../client";
import { toPerson, type Person } from "./mappers";

const USER_COLUMNS = "id, username, full_name, job_title, role, preferred_language, manager_id, joined_on, created_at";

export async function findUserByUsername(username: string): Promise<Person | null> {
  const { data, error } = await db()
    .from("app_users")
    .select(USER_COLUMNS)
    .eq("username", username.trim().toLowerCase())
    .maybeSingle();
  if (error) fail("findUserByUsername", error);
  return data ? toPerson(data) : null;
}

export async function getUserById(id: string): Promise<Person | null> {
  const { data, error } = await db().from("app_users").select(USER_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("getUserById", error);
  return data ? toPerson(data) : null;
}

/** Direct reports of a manager, alphabetical. */
export async function listTeam(managerId: string): Promise<Person[]> {
  const { data, error } = await db()
    .from("app_users")
    .select(USER_COLUMNS)
    .eq("manager_id", managerId)
    .eq("role", "employee")
    .order("full_name");
  if (error) fail("listTeam", error);
  return (data ?? []).map(toPerson);
}

/**
 * An employee, but only if they report to this manager. Authorization is part
 * of the query, so a manager can never load someone else's report by id.
 */
export async function getTeamMember(managerId: string, employeeId: string): Promise<Person | null> {
  const { data, error } = await db()
    .from("app_users")
    .select(USER_COLUMNS)
    .eq("id", employeeId)
    .eq("manager_id", managerId)
    .eq("role", "employee")
    .maybeSingle();
  if (error) fail("getTeamMember", error);
  return data ? toPerson(data) : null;
}

/** Usernames shown as demo accounts on the login page. */
export async function listDemoAccounts(): Promise<Pick<Person, "username" | "fullName" | "role" | "jobTitle">[]> {
  const { data, error } = await db()
    .from("app_users")
    .select("username, full_name, role, job_title")
    .order("role") // enum order: 'manager' is declared first, so managers come first
    .order("full_name");
  if (error) fail("listDemoAccounts", error);
  return (data ?? []).map((r) => ({ username: r.username, fullName: r.full_name, role: r.role, jobTitle: r.job_title }));
}
