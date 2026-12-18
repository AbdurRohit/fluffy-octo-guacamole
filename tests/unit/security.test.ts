import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashInput, stableStringify } from "@/lib/hash";
import { isRateLimited, rateLimit, recordHit, resetRateLimits } from "@/lib/rate-limit";
import { homeFor, signSession, verifySession } from "@/lib/session-token";
import { LoginInput, ReviewInput } from "@/lib/validation";

const SECRET = "a-test-secret-that-is-long-enough-123456";

describe("session token", () => {
  it("round-trips a valid session", async () => {
    const token = await signSession({ userId: "u1", role: "manager" }, SECRET);
    expect(await verifySession(token, SECRET)).toEqual({ userId: "u1", role: "manager" });
  });

  it("rejects tampered, foreign or missing tokens", async () => {
    const token = await signSession({ userId: "u1", role: "employee" }, SECRET);
    const [h, p, s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p!, "base64url").toString()), role: "manager" })).toString("base64url");
    expect(await verifySession(`${h}.${forged}.${s}`, SECRET)).toBeNull();
    expect(await verifySession(token, "another-secret-that-is-long-enough-999")).toBeNull();
    expect(await verifySession(undefined, SECRET)).toBeNull();
    expect(await verifySession("garbage", SECRET)).toBeNull();
  });

  it("rejects expired tokens", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-18T08:00:00Z"));
      const token = await signSession({ userId: "u1", role: "manager" }, SECRET);
      vi.setSystemTime(new Date("2026-12-18T17:00:01Z")); // 9h later, TTL is 8h
      expect(await verifySession(token, SECRET)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("refuses to sign with a weak secret", async () => {
    await expect(signSession({ userId: "u1", role: "manager" }, "short")).rejects.toThrow(/SESSION_SECRET/);
  });

  it("routes each role to its home", () => {
    expect(homeFor("manager")).toBe("/manager");
    expect(homeFor("employee")).toBe("/employee");
  });
});

describe("input validation", () => {
  const valid = {
    employeeId: "0b7f6a1e-4c2d-4e8a-9f1b-2a3c4d5e6f70",
    period: "2026-12",
    scores: { outputQuality: 4, attendance: 3, teamwork: 5 },
    comment: "  Accurate temperature logs all month, two late starts.  ",
    focusItem: "  ",
    aiAssisted: false,
    aiCheck: "passed",
  };

  it("trims text and turns an empty focus item into null", () => {
    const out = ReviewInput.parse(valid);
    expect(out.comment).toBe("Accurate temperature logs all month, two late starts.");
    expect(out.focusItem).toBeNull();
  });

  it.each([
    ["score above 5", { scores: { outputQuality: 6, attendance: 3, teamwork: 5 } }],
    ["score below 1", { scores: { outputQuality: 0, attendance: 3, teamwork: 5 } }],
    ["fractional score", { scores: { outputQuality: 3.5, attendance: 3, teamwork: 5 } }],
    ["short comment", { comment: "ok" }],
    ["bad period", { period: "2026-13" }],
    ["bad uuid", { employeeId: "1; drop table reviews" }],
    ["unknown ai check", { aiCheck: "maybe" }],
  ])("rejects %s", (_, patch) => {
    expect(ReviewInput.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it("normalises login usernames", () => {
    expect(LoginInput.parse({ username: "  Meera ", password: "x" }).username).toBe("meera");
  });
});

describe("rate limiter", () => {
  beforeEach(() => resetRateLimits());
  afterEach(() => resetRateLimits());

  it("allows up to the limit inside the window, then blocks", () => {
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 1000, 0).ok).toBe(true);
    expect(rateLimit("k", 3, 1000, 10)).toMatchObject({ ok: false });
    expect(rateLimit("k", 3, 1000, 1001).ok).toBe(true); // window slid
    expect(rateLimit("other", 3, 1000, 10).ok).toBe(true); // keys are separate
  });

  it("login style: only recorded failures count, checking alone does not", () => {
    for (let i = 0; i < 20; i++) expect(isRateLimited("login", 3, 60_000, i)).toBe(false); // checks are free
    recordHit("login", 100);
    recordHit("login", 200);
    expect(isRateLimited("login", 3, 60_000, 300)).toBe(false);
    recordHit("login", 300);
    expect(isRateLimited("login", 3, 60_000, 400)).toBe(true); // 3 failures: locked
    expect(isRateLimited("login", 3, 60_000, 60_101)).toBe(false); // first failure expired
  });
});

describe("cache keys", () => {
  it("hash the same data the same way regardless of key order", () => {
    expect(stableStringify({ b: 1, a: [1, { d: 2, c: 3 }] })).toBe('{"a":[1,{"c":3,"d":2}],"b":1}');
    expect(hashInput({ x: 1, y: 2 })).toBe(hashInput({ y: 2, x: 1 }));
    expect(hashInput({ x: 1 })).not.toBe(hashInput({ x: 2 }));
  });
});
