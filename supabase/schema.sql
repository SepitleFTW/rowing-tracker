-- RowTrack database schema
-- Run this in the Supabase SQL editor

-- Athletes table
create table if not exists public.athletes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  school      text not null default '',
  age_group   text not null default 'Junior' check (age_group in ('Junior', 'Open')),
  gender      text not null default 'M' check (gender in ('M', 'F')),
  pin         text,
  created_at  timestamptz not null default now()
);

-- Sessions table
create table if not exists public.sessions (
  id            uuid primary key default gen_random_uuid(),
  athlete_id    uuid not null references public.athletes(id) on delete cascade,
  session_type  text not null default 'erg' check (session_type in ('erg', 'water')),
  distance_m    integer not null,
  time_seconds  float not null,
  split_seconds float not null,
  spm           integer not null,
  avg_hr        integer,
  max_hr        integer,
  rpe           integer check (rpe between 1 and 10),
  notes         text,
  photo_url     text,
  ai_extracted  boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Indexes for common queries
create index if not exists sessions_athlete_idx on public.sessions(athlete_id);
create index if not exists sessions_distance_idx on public.sessions(distance_m);
create index if not exists sessions_created_idx on public.sessions(created_at desc);

-- Enable Row Level Security (public read for MVP; tighten when coach auth is added)
alter table public.athletes enable row level security;
alter table public.sessions enable row level security;

create policy "Public read athletes" on public.athletes for select using (true);
create policy "Public insert athletes" on public.athletes for insert with check (true);
create policy "Public delete athletes" on public.athletes for delete using (true);

create policy "Public read sessions" on public.sessions for select using (true);
create policy "Public insert sessions" on public.sessions for insert with check (true);
create policy "Public delete sessions" on public.sessions for delete using (true);

-- Supabase Storage bucket for PM5 photos
-- Run in dashboard or via Supabase CLI:
-- insert into storage.buckets (id, name, public) values ('session-photos', 'session-photos', true);
