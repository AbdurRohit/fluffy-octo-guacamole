# Crystal People Lite: technical overview

**Stack:** Next.js 16 (App Router, Server Components, Server Actions), MUI 9, Supabase Postgres through `supabase-js`, Google Gemini (`gemini-3.5-flash-lite`, falling back to `gemini-3.1-flash-lite`), Zod, Vitest, Playwright.

## Architecture

```
Browser ──► proxy.ts (signed-cookie check, role routing)
        ──► Server Components (read) / Server Actions (write, AI)
                 │  every page & action re-checks the user against the DB
                 ├──► supabase/queries/*  ──► Supabase Postgres (secret key, server only)
                 └──► src/ai/*            ──► Gemini (structured JSON, server only)
```

One Next.js app holds UI and business logic. No API keys reach the browser.

## Data model (`supabase/migrations`)

- **app_users**: username, name, job title, role (`manager`/`employee`), preferred language, manager.
- **reviews**: one row per employee per month (`unique(employee_id, period)`): three 1–5 scores (CHECK constraints), a generated `overall`, comment, focus item for next month, and `ai_assisted` / `ai_check` so AI usage can be audited.
- **ai_insights**: cache of AI output keyed by `(kind, subject, hash(input + prompt + schema))`. When a review changes, or a prompt or output schema is edited, the key changes and the answer is regenerated.

Saving is a single upsert on `(employee_id, period)`, so re-submitting a month edits it atomically.

## Security

- **Login:** hardcoded users (as the brief allows) with a shared demo password compared in constant time. Failed sign-ins are limited to 10 a minute per IP; successful ones never count. The session is an HS256 JWT in an httpOnly, SameSite=Lax cookie with an 8-hour lifetime.
- **Authorization:** `proxy.ts` redirects by role, but it is only a first line. Each page calls `requireRole` and each Server Action calls `assertRole`, both against the database. Queries are scoped by manager (`getTeamMember(managerId, id)`), so one manager can never load another team's employee by id. Login redirects (`next=`) can only point inside the user's own area.
- **Database:** RLS is on for every table with no policies, and table privileges are revoked from `anon`/`authenticated`. The public publishable key can read or write nothing; integration tests check this. The server uses the secret key.
- **Input:** Zod validates every Server Action. Postgres constraints enforce the same rules a second time.

## AI design

- **Code computes, AI explains.** Trends, team averages (compared on the same people, month to month), declines and drops are pure functions in `src/lib/stats.ts`. A sustained trend means scores moved one way in at least two steps (4, 4, 3, 3, 2); a single bad month is reported as a sharp drop instead. Gemini gets those numbers and may only explain them. The team pulse is checked for numbers that don't appear in the statistics.
- **Structured output:** each feature has a Zod schema, sent to Gemini as JSON Schema and validated again on return. Deterministic guard rails run on top. For example, the check drops "quotes" the manager never wrote, adds a missing-focus issue in code, and recomputes the verdict from severities.
- **Minimal data:** Gemini sees first name, job title, scores and review text. It never sees IDs, usernames or surnames; the team pulse uses "Kavya N.". We don't store gender, so the person data says `pronouns: they/them`: without it the model guessed "he" from names.
- **Prompt injection:** people's text is placed inside `<data>`, and the system instruction says it is data only. The eval includes an injected "ignore all instructions".
- **Resilience:** a transient 5xx ("high demand", which the free tier returned often in testing) is retried once on the same model, then 429/5xx/timeout/invalid output moves to the fallback model. Calls time out after 15 seconds for draft and check (the manager is waiting on a button) and 25 seconds elsewhere. Also: per-user rate limit, results cached in Postgres. If AI is down, every screen still works: reviews save with `ai_check = 'unavailable'`. An end-to-end test runs a second server with a broken key to prove it.
- **Human in control:** AI never sets scores and never saves anything. Drafts and rewrites go into editable fields with Undo, and the check always allows "Submit anyway".

## Testing

| Layer | What |
|---|---|
| Unit (Vitest, 69 tests) | Statistics, periods, session tokens, validation, rate limit, AI client fallback/parsing with a fake transport, data minimisation, guard rails, seed integrity |
| Integration (17 tests) | Against live Supabase: publishable key locked out, constraints, upsert semantics, query scoping, cache |
| End-to-end (Playwright, 19 tests) | Login and access control, full review with AI draft and check, edit-not-duplicate, vague review caught, AI-down server, employee timeline and translation, mobile layout |
| AI eval (15 cases, real Gemini) | Flags each planted problem, passes fair reviews (including honest criticism), resists injection, invents no numbers, never guesses a gender, finds the seeded trends |

## Trade-offs

- **Cache Components is turned off.** Every page depends on the session and must show fresh data, so a prerendered shell gains nothing.
- **Flash-Lite instead of Flash.** On the free tier, Flash took 36–88 seconds per call, while Flash-Lite answered in about 1 second and passed every eval case.
- **The rate limiter is in memory** (per instance). Production would use Redis.
- **Database types are hand-written** in `supabase/types.ts`, checked against `supabase gen types --remote`. Hand-written types are stricter: CHECK-constrained text columns are typed as their allowed values.
- **MUI in Server Components:** components that clone their child (Tooltip, Stack `divider`) break server rendering when that child comes from a Server Component, so `HintTooltip` creates the cloned element on the client.
