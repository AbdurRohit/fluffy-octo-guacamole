-- =============================================================================
-- Crystal People Lite: initial schema
--
-- Access model
--   The app has a hardcoded login (no Supabase Auth), so Postgres cannot tell
--   users apart. All reads/writes therefore happen on the server with the
--   SECRET key (service_role, bypasses RLS). RLS is enabled with NO policies
--   and table privileges are revoked from anon/authenticated, so the public
--   (publishable) key can read or write nothing.
-- =============================================================================

create type public.app_role as enum ('manager', 'employee');

-- -----------------------------------------------------------------------------
-- People
-- -----------------------------------------------------------------------------
create table public.app_users (
  id                 uuid primary key default gen_random_uuid(),
  username           text not null unique
                       check (username ~ '^[a-z][a-z0-9_.-]{2,31}$'),
  full_name          text not null
                       check (char_length(btrim(full_name)) between 2 and 80),
  job_title          text not null
                       check (char_length(btrim(job_title)) between 2 and 80),
  role               public.app_role not null,
  preferred_language text not null default 'en'
                       check (preferred_language in ('en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn')),
  manager_id         uuid references public.app_users (id) on delete set null,
  joined_on          date not null default current_date,
  created_at         timestamptz not null default now(),
  constraint app_users_employee_has_manager
    check (role = 'manager' or manager_id is not null)
);

comment on table public.app_users is 'Hardcoded demo users: one manager and their direct reports.';

create index app_users_manager_idx on public.app_users (manager_id);

-- -----------------------------------------------------------------------------
-- Monthly reviews: exactly one row per employee per month
-- -----------------------------------------------------------------------------
create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references public.app_users (id) on delete cascade,
  manager_id     uuid not null references public.app_users (id) on delete restrict,
  -- First day of the reviewed month, e.g. 2026-12-01.
  period         date not null
                   check (period = date_trunc('month', period)::date),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance     smallint not null check (attendance between 1 and 5),
  teamwork       smallint not null check (teamwork between 1 and 5),
  overall        numeric(3, 2) generated always as
                   (round((output_quality + attendance + teamwork) / 3.0, 2)) stored,
  comment        text not null
                   check (char_length(btrim(comment)) between 20 and 4000),
  -- One concrete goal for next month; the next review follows up on it.
  focus_item     text check (focus_item is null or char_length(focus_item) <= 500),
  -- Did the manager use the AI draft? What happened at the AI pre-submit check?
  ai_assisted    boolean not null default false,
  ai_check       text not null default 'not_run'
                   check (ai_check in ('passed', 'overridden', 'unavailable', 'not_run')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint reviews_one_per_month unique (employee_id, period),
  constraint reviews_not_self check (employee_id <> manager_id)
);

comment on table public.reviews is 'One row per employee per month: three 1-5 scores, written feedback and a focus item.';

create index reviews_period_idx on public.reviews (period);
create index reviews_manager_period_idx on public.reviews (manager_id, period);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- AI result cache. Keyed by a hash of the exact input, so a cached result is
-- reused only while the underlying reviews are unchanged.
-- -----------------------------------------------------------------------------
create table public.ai_insights (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('brief', 'team_pulse', 'summary', 'translation')),
  subject_key text not null,
  input_hash  text not null,
  content     jsonb not null,
  model       text not null,
  created_at  timestamptz not null default now(),
  constraint ai_insights_unique_input unique (kind, subject_key, input_hash)
);

comment on table public.ai_insights is 'Cache of Gemini outputs (team pulse, summaries, briefs, translations).';

-- -----------------------------------------------------------------------------
-- Lock down the public Data API
-- -----------------------------------------------------------------------------
alter table public.app_users   enable row level security;
alter table public.reviews     enable row level security;
alter table public.ai_insights enable row level security;

revoke all on table public.app_users, public.reviews, public.ai_insights from anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
