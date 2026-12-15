-- 사주 AI 풀이의 하루 사용량(IP별·전체)을 세는 테이블과 함수. Supabase SQL Editor에서 한 번 실행
create table if not exists public.saju_usage (
  day date not null default (now() at time zone 'Asia/Seoul')::date,
  ip  text not null,
  n   int  not null default 0,
  primary key (day, ip)
);
alter table public.saju_usage enable row level security; -- 정책 없음: service_role만 접근

create or replace function public.saju_hit(p_ip text)
returns table (ip_n int, day_total int)
language sql security definer set search_path = public as $$
  insert into saju_usage (ip, n) values (p_ip, 1)
  on conflict (day, ip) do update set n = saju_usage.n + 1;
  select (select n from saju_usage where day = (now() at time zone 'Asia/Seoul')::date and ip = p_ip),
         (select coalesce(sum(n), 0)::int from saju_usage where day = (now() at time zone 'Asia/Seoul')::date);
$$;
revoke all on function public.saju_hit(text) from public, anon, authenticated;
grant execute on function public.saju_hit(text) to service_role;
