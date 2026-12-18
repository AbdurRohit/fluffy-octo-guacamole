# Crystal People Lite

Monthly performance check-ins for a 20-person cold-chain operations team.
Managers score each person 1–5 on **Output Quality**, **Attendance** and **Teamwork**, write feedback and set one focus item for next month. Employees see their history on a timeline.

AI (Google Gemini) is built into the review itself:

| Feature | Where | What it does |
|---|---|---|
| Pre-review brief | Review page | Summarises the last reviews and follows up on last month's focus item |
| Draft from notes | Review form | Turns rough notes + scores into a specific comment and a focus item; the manager edits |
| Pre-submit check | Submit button | Flags score/comment mismatches, vague, personal, harsh or biased wording; offers a rewrite; never blocks |
| Team pulse | Manager dashboard | Statistics are computed in code; Gemini explains them and says who needs attention |
| Progress summary | Profile / employee home | Strengths, growth areas, trajectory, and whether past focus items were achieved |
| Translate feedback | Employee timeline | Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada (English stays the official record) |

Why these, and what's next: [docs/AI_NOTE.md](docs/AI_NOTE.md). Architecture: [docs/TECHNICAL.md](docs/TECHNICAL.md).

### AI Features
### 1. Convert rough notes:
![alt text](docs/images/{35E10E74-0E5F-49E4-9C7D-1BF81281D29A}.png)
### 2. AI profile monthly overview:
![alt text](docs/images/{EC095454-9B48-45FD-9639-D78B3155F10E}.png)
### 3. Trend metrices on previous performance:
![alt text](docs/images/{EDF240A2-12E4-44DA-A13E-39D3B3075C6A}.png)
## Stack

Next.js 16 (App Router, Server Actions) · MUI 9 (+ MUI Lab Timeline, MUI X Charts) · Supabase Postgres via `supabase-js` · Gemini via `@google/genai` · Zod · Vitest · Playwright

## Setup

Requires Node 20.9+ (tested on Node 24).

```bash
npm install
cp .env.example .env          # then fill in the values (see comments in the file)
npm run db:push               # create tables from supabase/migrations (needs SUPABASE_DB_URL)
npm run db:seed               # 1 manager, 20 employees, Jun–Dec 2026 reviews
npm run dev                   # http://localhost:3000
```

No `SUPABASE_DB_URL`? Paste `supabase/migrations/20261218000000_init.sql` into the Supabase SQL Editor and run it instead of `db:push`.

# DB Schema
![alt text](docs/images/{23BD1AF9-BF25-4DBB-BB40-FAD8AC4AC3C6}.png)
Two setup traps:
- Use the **Session pooler** connection string (Supabase → Connect). The direct `db.<ref>.supabase.co` host is IPv6-only and fails on networks without IPv6.
- The Supabase CLI parses `.env` strictly: every line must be `KEY=value` or a `#` comment. A stray line without `=` stops `db:push` with "failed to parse environment file".

## Demo logins

All demo users share the password in `DEMO_PASSWORD` (default `crystal-demo-2026`). The login page lists every account; click one to fill the form.

| Username | Who | Good for seeing |
|---|---|---|
| `meera` | Meera Kapoor, Operations Manager | Dashboard, team pulse, writing reviews |
| `rohan` | Reefer Truck Driver | Attendance improving after focus items; Marathi translation |
| `kavya` | Dispatch Coordinator | Teamwork declining over 6 months (not yet reviewed for December) |
| `zoya` | Dispatch Coordinator | New joiner, 3 reviews |
| `priya` | QA Inspector | Consistently top scores; Tamil translation |

December 2026 is half done (9 of 20 reviewed), so the manager has real work to do.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run check` | Typecheck + lint + unit tests |
| `npm run test:unit` | Unit tests (no network) |
| `npm run test:db` | Integration tests against Supabase (reseeds the data) |
| `npm run test:e2e` | Playwright end-to-end tests on a production build (reseeds the data) |
| `npm run ai:eval` | Quality eval of the AI features against real Gemini (~15 calls) |
| `npm run db:push` | Apply migrations with the Supabase CLI |
| `npm run db:seed` | Reset the demo data |


## Project layout

```
supabase/                 ALL database code
  migrations/             schema, constraints, RLS lock-down
  queries/                the only functions the app uses to read/write data
  seed/                   deterministic demo data + reset script
  client.ts, types.ts
src/
  app/                    routes: /login, /manager, /manager/review/[id], /manager/employees/[id], /employee
  actions/                Server Actions (auth, reviews, AI)
  ai/                     Gemini client, schemas, prompts, the six features
  lib/                    auth, session, statistics, validation, periods
  components/             shared UI (MUI)
  proxy.ts                route guard (Next 16's renamed middleware)
tests/                    unit, integration, e2e, ai-eval
```

An ESLint rule blocks importing `@supabase/supabase-js` anywhere in `src/`, so the `supabase/` boundary can't be broken by accident.

## Deploying (Vercel)

1. Import the repo, framework preset Next.js.
2. Add the environment variables from `.env.example` (`SUPABASE_DB_URL` is not needed at runtime).
3. Run `npm run db:push && npm run db:seed` once from your machine.

Free Supabase projects pause after about a week without traffic. Open the app before sharing the link.
