-- Kör detta i Supabase SQL Editor för en permanent topplista.
create table if not exists public.scores (
  id bigint generated always as identity primary key,
  player_name text not null check (char_length(player_name) between 1 and 24),
  score integer not null check (score between 0 and 202),
  duration_seconds integer not null check (duration_seconds >= 0),
  created_at timestamptz not null default now()
);

alter table public.scores enable row level security;

drop policy if exists "Scores are publicly readable" on public.scores;
create policy "Scores are publicly readable"
  on public.scores for select to anon, authenticated using (true);

drop policy if exists "Anyone can submit a score" on public.scores;
create policy "Anyone can submit a score"
  on public.scores for insert to anon, authenticated
  with check (
    char_length(player_name) between 1 and 24
    and score between 0 and 202
    and duration_seconds >= 0
  );

create index if not exists scores_leaderboard_idx
  on public.scores (score desc, duration_seconds asc, created_at asc);