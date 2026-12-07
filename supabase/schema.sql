-- منظمة سواعد دوبا للبناء الخيرية — قاعدة البيانات
-- شغّل هذا الملف مرة واحدة في Supabase ← SQL Editor

create extension if not exists pgcrypto;

-- ── المدراء ─────────────────────────────────────────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.admins_empty() returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.admins);
$$;

-- أول مستخدم مسجّل يصبح المدير (مرة واحدة فقط)
create or replace function public.claim_first_admin() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.admins) then
    return exists (select 1 from public.admins where user_id = auth.uid());
  end if;
  insert into public.admins(user_id) values (auth.uid());
  return true;
end $$;

drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins for select using (public.is_admin());
drop policy if exists admins_write on public.admins;
create policy admins_write on public.admins for all using (public.is_admin()) with check (public.is_admin());

-- ── الأعضاء ─────────────────────────────────────────────
create sequence if not exists public.member_no_seq start 1;

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 3 and 120),
  phone text not null check (char_length(phone) between 6 and 30),
  title text not null default 'عضو',
  area text,
  skills text,
  is_volunteer boolean not null default false,
  photo_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  member_no text unique,
  issued_at date,
  expires_at date,
  card_token uuid not null default gen_random_uuid() unique,
  admin_note text,
  created_at timestamptz not null default now()
);
alter table public.members enable row level security;

-- الطلب من الزائر: تُفرض القيم الحساسة بغضّ النظر عمّا أُرسل
create or replace function public.members_guard() returns trigger
language plpgsql as $$
begin
  if not public.is_admin() then
    new.status := 'pending';
    new.member_no := null;
    new.issued_at := null;
    new.expires_at := null;
    new.admin_note := null;
    new.card_token := gen_random_uuid();
    if new.title not in ('عضو','متطوع') then new.title := 'عضو'; end if;
  end if;
  return new;
end $$;
drop trigger if exists members_guard on public.members;
create trigger members_guard before insert on public.members
for each row execute function public.members_guard();

-- لا إدخال مباشر من الزوار: التقديم يمر عبر apply_member فقط
drop policy if exists members_apply on public.members;
drop policy if exists members_admin on public.members;
create policy members_admin on public.members for all using (public.is_admin()) with check (public.is_admin());

-- التقديم يرجع رابط البطاقة الخاص بالمتقدّم فقط
create or replace function public.apply_member(
  p_full_name text, p_phone text, p_title text, p_area text,
  p_skills text, p_is_volunteer boolean, p_photo_url text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  insert into public.members(full_name, phone, title, area, skills, is_volunteer, photo_url)
  values (trim(p_full_name), trim(p_phone), coalesce(nullif(p_title,''),'عضو'), p_area, p_skills, coalesce(p_is_volunteer,false), p_photo_url)
  returning card_token into t;
  return t;
end $$;

-- اعتماد العضو: رقم عضوية تسلسلي وصلاحية ثلاث سنوات
create or replace function public.approve_member(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select member_no into n from public.members where id = p_id;
  if n is null then
    n := 'SD-TAF-' || lpad(nextval('public.member_no_seq')::text, 4, '0');
  end if;
  update public.members
     set status = 'approved', member_no = n,
         issued_at = coalesce(issued_at, current_date),
         expires_at = coalesce(expires_at, (current_date + interval '3 years')::date)
   where id = p_id;
  return n;
end $$;

-- بطاقة العضو عبر الرابط الخاص (بدون تسجيل دخول)
create or replace function public.get_card(p_token uuid)
returns table (full_name text, phone text, title text, photo_url text, status text,
               member_no text, issued_at date, expires_at date)
language sql stable security definer set search_path = public as $$
  select full_name, phone, title, photo_url, status, member_no, issued_at, expires_at
    from public.members where card_token = p_token;
$$;

-- التحقق من البطاقة عبر رمز QR: الحد الأدنى من البيانات
create or replace function public.verify_member(p_no text)
returns table (full_name text, title text, status text, expires_at date, photo_url text)
language sql stable security definer set search_path = public as $$
  select full_name, title,
         case when status = 'approved' and expires_at < current_date then 'expired' else status end,
         expires_at, photo_url
    from public.members where member_no = upper(trim(p_no)) and member_no is not null;
$$;

-- ── التوعية ─────────────────────────────────────────────
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  category text not null default 'توعية',
  image_url text,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.posts enable row level security;
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select using (published or public.is_admin());
drop policy if exists posts_admin on public.posts;
create policy posts_admin on public.posts for all using (public.is_admin()) with check (public.is_admin());

-- ── طلبات الخدمة ────────────────────────────────────────
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  phone text not null check (char_length(phone) between 6 and 30),
  area text,
  kind text not null default 'أخرى',
  details text check (char_length(coalesce(details,'')) <= 2000),
  family_size int,
  status text not null default 'new' check (status in ('new','in_progress','done','rejected')),
  admin_note text,
  created_at timestamptz not null default now()
);
alter table public.requests enable row level security;

create or replace function public.requests_guard() returns trigger
language plpgsql as $$
begin
  if not public.is_admin() then new.status := 'new'; new.admin_note := null; end if;
  return new;
end $$;
drop trigger if exists requests_guard on public.requests;
create trigger requests_guard before insert on public.requests
for each row execute function public.requests_guard();

drop policy if exists requests_insert on public.requests;
create policy requests_insert on public.requests for insert with check (true);
drop policy if exists requests_admin on public.requests;
create policy requests_admin on public.requests for all using (public.is_admin()) with check (public.is_admin());

-- ── الصلاحيات للوظائف ───────────────────────────────────
grant execute on function public.apply_member(text,text,text,text,text,boolean,text) to anon, authenticated;
grant execute on function public.get_card(uuid) to anon, authenticated;
grant execute on function public.verify_member(text) to anon, authenticated;
grant execute on function public.approve_member(uuid) to authenticated;
grant execute on function public.claim_first_admin() to authenticated;
grant execute on function public.admins_empty() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant usage on sequence public.member_no_seq to authenticated;

-- ── صور الأعضاء والمقالات ───────────────────────────────
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;

drop policy if exists photos_read on storage.objects;
create policy photos_read on storage.objects for select using (bucket_id = 'photos');
drop policy if exists photos_upload_apply on storage.objects;
create policy photos_upload_apply on storage.objects for insert
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = 'apply');
drop policy if exists photos_admin on storage.objects;
create policy photos_admin on storage.objects for all
  using (bucket_id = 'photos' and public.is_admin())
  with check (bucket_id = 'photos' and public.is_admin());

-- ── صلاحيات الجداول (المشاريع الجديدة لا تمنحها تلقائياً؛ RLS يبقى هو الحَكَم) ──
grant usage on schema public to anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert on public.requests to anon, authenticated;
grant select, insert, update, delete on public.posts, public.requests, public.members, public.admins to authenticated;
