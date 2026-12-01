-- Bol Pao schema. Plain Postgres; runs automatically on first `docker compose up`
-- (mounted into /docker-entrypoint-initdb.d). No login in the demo: only the app server talks to the DB.

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('child', 'stroke')),
  name text not null check (char_length(name) between 1 and 60),
  age_years numeric check (age_years is null or (age_years > 0 and age_years < 120)),
  lang text not null,
  consent_at timestamptz not null,
  flags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('screening', 'practice', 'stroke')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  item_id text not null,
  level text not null check (level in ('word', 'phrase', 'sentence')),
  outcome text not null check (outcome in ('correct', 'substituted', 'missing', 'unclear')),
  sound text,
  heard text not null default '',
  audio_path text,
  created_at timestamptz not null default now()
);

create table public.screenings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  result text not null check (result in ('on_track', 'practise', 'specialist')),
  accuracy numeric not null check (accuracy between 0 and 1),
  weak_sounds text[] not null default '{}',
  reviewed_at timestamptz,
  therapist_note text,
  created_at timestamptz not null default now()
);

create index attempts_profile_created_idx on public.attempts (profile_id, created_at);
create index sessions_profile_idx on public.sessions (profile_id, started_at);
create index screenings_profile_idx on public.screenings (profile_id, created_at);
