-- 블록 카세트 순위표 테이블: Supabase 대시보드 → SQL Editor에 붙여 넣고 Run (한 번만)
create table if not exists public.game_scores (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 1 and 12),
  score integer not null check (score between 1 and 10000000),
  best_combo integer not null default 0 check (best_combo between 0 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists game_scores_score_idx on public.game_scores (score desc, created_at);

alter table public.game_scores enable row level security;
-- 누구나 보기·등록만 가능. 고치기·지우기는 대시보드에서만
create policy "game_scores_read" on public.game_scores for select using (true);
create policy "game_scores_insert" on public.game_scores for insert with check (true);
grant select, insert on public.game_scores to anon;
