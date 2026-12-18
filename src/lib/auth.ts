// Data Access Layer for identity. Every page and Server Action calls one of
// these, so authorization never relies on the proxy alone.
import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserById } from "@db/queries/users";
import type { AppRole, Person } from "@db/queries/mappers";
import { homeFor, SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession } from "./session-token";

export const getCurrentUser = cache(async (): Promise<Person | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  const user = await getUserById(session.userId);
  // The role in the token must still match the database.
  if (!user || user.role !== session.role) return null;
  return user;
});

/** For pages: redirects instead of throwing. */
export async function requireRole(role: AppRole): Promise<Person> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(homeFor(user.role));
  return user;
}

export class AuthError extends Error {
  constructor(message = "Not authorized") {
    super(message);
    this.name = "AuthError";
  }
}

/** For Server Actions: throws, so the action returns an error result. */
export async function assertRole(role: AppRole): Promise<Person> {
  const user = await getCurrentUser();
  if (!user || user.role !== role) throw new AuthError();
  return user;
}

export async function startSession(user: Person): Promise<void> {
  const token = await signSession({ userId: user.id, role: user.role });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Constant-time comparison against the shared demo password. */
export function isValidDemoPassword(password: string): boolean {
  const expected = process.env.DEMO_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
