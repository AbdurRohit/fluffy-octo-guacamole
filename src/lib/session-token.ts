// Signed session token (HS256 JWT). Pure: used by proxy.ts, server code and tests.
import { jwtVerify, SignJWT } from "jose";
import type { AppRole } from "@db/queries/mappers";

export const SESSION_COOKIE = "cpl_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // one working shift

export type SessionPayload = { userId: string; role: AppRole };

function key(secret: string | undefined): Uint8Array {
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload, secret = process.env.SESSION_SECRET): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .setAudience("crystal-people-lite")
    .sign(key(secret));
}

export async function verifySession(token: string | undefined, secret = process.env.SESSION_SECRET): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"], audience: "crystal-people-lite" });
    const role = payload.role;
    if (typeof payload.sub !== "string" || (role !== "manager" && role !== "employee")) return null;
    return { userId: payload.sub, role };
  } catch {
    return null;
  }
}

export function homeFor(role: AppRole): string {
  return role === "manager" ? "/manager" : "/employee";
}
