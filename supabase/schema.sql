-- WonderHome – Speak & Build · Supabase schema (chạy 1 lần trong Supabase > SQL Editor)

-- 1) Bảng tiến độ học sinh
create table if not exists public.wh_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  class_name text,
  unit5 jsonb not null default '{}'::jsonb,
  total_stars int not null default 0,
  boss_audio_path text,
  tutorial_seen boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2) Danh sách email giáo viên được xem toàn bộ tiến độ
create table if not exists public.wh_teachers (
  email text primary key
);
-- Ví dụ: insert into public.wh_teachers(email) values ('giaovien@truong.edu.vn');

alter table public.wh_progress enable row level security;
alter table public.wh_teachers enable row level security;

create or replace function public.wh_is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.wh_teachers t where lower(t.email) = lower(auth.jwt() ->> 'email'));
$$;

drop policy if exists "student manages own row" on public.wh_progress;
create policy "student manages own row" on public.wh_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "teacher reads all" on public.wh_progress;
create policy "teacher reads all" on public.wh_progress
  for select using (public.wh_is_teacher());

drop policy if exists "teacher sees own email" on public.wh_teachers;
create policy "teacher sees own email" on public.wh_teachers
  for select using (lower(email) = lower(auth.jwt() ->> 'email'));

-- 3) Kho ghi âm Vòng 6 (riêng tư)
insert into storage.buckets (id, name, public) values ('wh-recordings', 'wh-recordings', false)
on conflict (id) do nothing;

drop policy if exists "student uploads own audio" on storage.objects;
create policy "student uploads own audio" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'wh-recordings' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "student updates own audio" on storage.objects;
create policy "student updates own audio" on storage.objects
  for update to authenticated
  using (bucket_id = 'wh-recordings' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "read own or teacher audio" on storage.objects;
create policy "read own or teacher audio" on storage.objects
  for select to authenticated
  using (bucket_id = 'wh-recordings' and ((storage.foldername(name))[1] = auth.uid()::text or public.wh_is_teacher()));

-- 4) Hồ sơ nhân vật: Chibi, xu, kho trang phục / đồ trang trí, bố cục phòng
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade
);
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists class_name text;
alter table public.profiles add column if not exists avatar jsonb;
alter table public.profiles add column if not exists coins int default 100;
alter table public.profiles add column if not exists owned_items jsonb default '[]'::jsonb;
alter table public.profiles add column if not exists decor_items jsonb default '{}'::jsonb;
alter table public.profiles add column if not exists room_layout jsonb default '[]'::jsonb;
alter table public.profiles add column if not exists updated_at timestamptz default now();
alter table public.profiles enable row level security;

drop policy if exists "wh own profile" on public.profiles;
create policy "wh own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "wh teacher reads profiles" on public.profiles;
create policy "wh teacher reads profiles" on public.profiles
  for select using (public.wh_is_teacher());
