-- Together To The Top: student profiles
-- Review this file and run it manually in Supabase SQL Editor only after backup.
-- This script is NOT executed by the app or GitHub.

create table if not exists public.student_profiles (
  nickname text primary key,
  bio varchar(160) not null default '',
  avatar_path text,
  updated_at timestamptz not null default now()
);

alter table public.student_profiles enable row level security;
grant select on public.student_profiles to anon, authenticated;

drop policy if exists "student_profiles_public_read" on public.student_profiles;
create policy "student_profiles_public_read"
on public.student_profiles for select
to anon, authenticated using (true);

-- Writes are intentionally RPC-only: the app has no Supabase Auth login.
-- Never grant direct INSERT/UPDATE to anon for this table.

create or replace function public.get_student_profile(p_nickname text)
returns table(nickname text, bio text, avatar_path text)
language sql
stable
security definer
set search_path = public
as $$
  select p.nickname, p.bio, p.avatar_path
  from public.student_profiles p
  where p.nickname = p_nickname
  limit 1;
$$;

revoke all on function public.get_student_profile(text) from public;
grant execute on function public.get_student_profile(text) to anon, authenticated;

create or replace function public.save_student_profile(p_nickname text, p_bio text, p_tok text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  h text;
  clean_bio text := left(btrim(coalesce(p_bio, '')), 160);
begin
  if p_nickname is null or p_tok is null or char_length(p_tok) < 16 then
    return 'bad';
  end if;
  h := encode(sha256(convert_to(p_tok, 'utf8')), 'hex');
  if not exists (
    select 1 from public.member_tokens
    where nickname = p_nickname and token_hash = h
  ) then
    return 'denied';
  end if;
  if not exists (select 1 from public.members where nickname = p_nickname) then
    return 'missing';
  end if;
  insert into public.student_profiles(nickname, bio, updated_at)
  values (p_nickname, clean_bio, now())
  on conflict (nickname) do update
    set bio = excluded.bio, updated_at = now();
  return 'ok';
end;
$$;

revoke all on function public.save_student_profile(text, text, text) from public;
grant execute on function public.save_student_profile(text, text, text) to anon, authenticated;

-- Public bucket: visitors can display avatars.
-- Uploads/deletes are deliberately NOT allowed directly from anon clients.
-- Use a Supabase Edge Function with the service-role key (server-side only),
-- validate member_tokens using the supplied device token, then upload to this bucket.
insert into storage.buckets (id, name, public)
values ('student-avatars', 'student-avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "student_avatars_public_read" on storage.objects;
create policy "student_avatars_public_read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'student-avatars');

-- Avatar path updates must also be performed by the trusted Edge Function.
-- Do not add an anon INSERT/UPDATE/DELETE policy to storage.objects.

-- Keep profile ownership in sync automatically when the existing
-- rename_member RPC updates member_tokens.nickname.
create or replace function public.sync_student_profile_nickname()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.nickname is distinct from old.nickname then
    update public.student_profiles
    set nickname = new.nickname, updated_at = now()
    where nickname = old.nickname;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_student_profile_nickname on public.member_tokens;
create trigger trg_sync_student_profile_nickname
after update of nickname on public.member_tokens
for each row execute function public.sync_student_profile_nickname();

-- Avatar upload remains disabled until a token-verifying Edge Function exists.
-- Never expose the Supabase service-role key in browser code.
