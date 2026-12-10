-- 회원 전용 페이지 설정: 회원 표·승인 확인 함수·비공개 저장소·접근 규칙 (Supabase SQL Editor에서 한 번 실행)

-- 1) 회원 표: 구글로 가입하면 자동으로 「승인 대기」로 들어온다
create table if not exists public.members (
  user_id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.members enable row level security;

create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'approved');
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'approved' and is_admin);
$$;

-- 자기 줄은 본인이, 전체는 관리자만 본다. 고치기는 관리자만
drop policy if exists "members_read" on public.members;
create policy "members_read" on public.members for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "members_admin_update" on public.members;
create policy "members_admin_update" on public.members for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, update on public.members to authenticated;

-- 가입 즉시 회원 표에 「승인 대기」로 넣는 트리거
create or replace function public.handle_new_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.members (user_id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_member on auth.users;
create trigger on_auth_user_created_member after insert on auth.users
  for each row execute function public.handle_new_member();

-- 2) 비공개 저장소: 승인된 회원만 읽는다 (올리기는 맥의 서비스 키로만)
insert into storage.buckets (id, name, public) values ('private', 'private', false)
  on conflict (id) do update set public = false;
drop policy if exists "private_read_approved" on storage.objects;
create policy "private_read_approved" on storage.objects for select to authenticated
  using (bucket_id = 'private' and public.is_approved());

-- 3) 관리자 지정: 사이트에서 구글로 한 번 로그인한 뒤, 아래 이메일을 내 구글 이메일로 바꿔 이 줄만 실행
-- update public.members set status = 'approved', is_admin = true where email = '내구글이메일@gmail.com';
