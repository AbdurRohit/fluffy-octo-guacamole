"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { findUserByUsername } from "@db/queries/users";
import { endSession, isValidDemoPassword, startSession } from "@/lib/auth";
import { isRateLimited, recordHit } from "@/lib/rate-limit";
import { homeFor } from "@/lib/session-token";
import { LoginInput } from "@/lib/validation";

export type LoginState = { error?: string; username?: string };

const LOGIN_FAILURES_PER_MINUTE = 10;

/** Only allow redirects back into the user's own area (no open redirects). */
function safeNext(next: unknown, home: string): string {
  if (typeof next !== "string" || !next.startsWith(home) || next.startsWith("//") || next.includes("\\")) return home;
  return next;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginInput.safeParse({ username: formData.get("username"), password: formData.get("password") });
  const username = String(formData.get("username") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input", username };

  // Brute-force protection: only FAILED attempts count, so normal sign-ins are never blocked.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limitKey = `login-failed:${ip}`;
  if (isRateLimited(limitKey, LOGIN_FAILURES_PER_MINUTE, 60_000)) {
    return { error: "Too many failed attempts. Please wait a minute and try again.", username };
  }

  const user = await findUserByUsername(parsed.data.username);
  // Same message for unknown user and wrong password.
  if (!user || !isValidDemoPassword(parsed.data.password)) {
    recordHit(limitKey);
    return { error: "Username or password is incorrect.", username };
  }

  await startSession(user);
  const home = homeFor(user.role);
  redirect(safeNext(formData.get("next"), home));
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/login");
}
