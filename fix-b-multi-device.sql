-- fix-b-multi-device.sql
-- السماح بجهازين لكل اسم (بدل جهاز واحد)، ولو دخل جهاز تالت: الأقدم بيتشال ويفضل الأحدث.
-- الرقم في مكان واحد بس: دالة public._dev_limit() — غيّر الـ 2 فيها وخلاص.
--
-- ليه: member_tokens كان فيها صف واحد لكل nickname، وacct_login بيمسحه ويكتب توكن الجهاز الجديد،
-- فأي دخول من جهاز تاني بيطرد الأجهزة التانية (bind_device بيرجّع 'taken' → التطبيق يمسح الاسم).
--
-- ⚠️ متشغّلوش غير بموافقة. كله جوه transaction واحد، والرجوع مذكور في الآخر.

begin;

-- 1) مكان واحد لعدد الأجهزة
create or replace function public._dev_limit() returns int language sql immutable as $$ select 2 $$;

-- 2) عمود جهاز مميّز + المفتاح الجديد (nickname, device_id)
alter table public.member_tokens add column if not exists device_id text;
update public.member_tokens set device_id = 'd1' where device_id is null;

do $$
declare pk text;
begin
  select conname into pk
  from pg_constraint
  where conrelid = 'public.member_tokens'::regclass and contype = 'p';
  if pk is not null then
    execute format('alter table public.member_tokens drop constraint %I', pk);
  end if;
end $$;

alter table public.member_tokens add primary key (nickname, device_id);

-- ترتيب الأجهزة: الأحدث آخر واحد (عشان نعرف نشيل الأقدم)
alter table public.member_tokens add column if not exists added_at timestamptz not null default now();

-- 3) bind_device: يسجّل الجهاز، ولو عدّى الحد يشيل الأقدم ويفضل الأحدث
create or replace function public.bind_device(nick text, tok text)
returns text language plpgsql security definer set search_path to 'public' as $function$
declare h text; n int; lim int := public._dev_limit();
begin
  if tok is null or char_length(tok) < 16 or nick is null or char_length(btrim(nick)) < 2 then return 'bad'; end if;
  h := encode(sha256(convert_to(tok, 'utf8')), 'hex');
  if exists (select 1 from member_tokens where nickname = nick and token_hash = h) then
    update member_tokens set added_at = now() where nickname = nick and token_hash = h;
    return 'ok';
  end if;
  select count(*) into n from member_tokens where nickname = nick;
  if n >= lim then
    delete from member_tokens
     where ctid in (select ctid from member_tokens where nickname = nick order by added_at asc limit (n - lim + 1));
  end if;
  insert into member_tokens (nickname, device_id, token_hash, added_at)
    values (nick, substr(h, 1, 12), h, now())
    on conflict (nickname, device_id) do update set token_hash = excluded.token_hash, added_at = now();
  return 'ok';
end $function$;

-- 4) acct_login: نفس المنطق (يفضل الأحدث ويشيل الأقدم بدل ما يمسح كل الأجهزة)
create or replace function public.acct_login(uname text, pass text, tok text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $function$
declare k text := public._acct_ukey(uname); v text; a accounts; h text := public._acct_th(tok);
        la login_attempts; n int; lim int := public._dev_limit();
begin
  if tok is null or char_length(tok) < 16 then return jsonb_build_object('r', 'bad'); end if;
  v := public._acct_verify(k, pass);
  if v = 'locked' then
    select * into la from login_attempts where username_lc = k;
    return jsonb_build_object('r', 'locked', 'wait_min', greatest(1, ceil(extract(epoch from (la.locked_until - now())) / 60)::int));
  end if;
  if v <> 'ok' then return jsonb_build_object('r', 'bad'); end if;
  select * into a from accounts where username_lc = k;
  if public._acct_is_blocked(a.nickname) then return jsonb_build_object('r', 'blocked'); end if;
  if a.must_change then return jsonb_build_object('r', 'must_change'); end if;
  if exists (select 1 from member_tokens where nickname = a.nickname and token_hash = h) then
    update member_tokens set added_at = now() where nickname = a.nickname and token_hash = h;
  else
    select count(*) into n from member_tokens where nickname = a.nickname;
    if n >= lim then
      delete from member_tokens
       where ctid in (select ctid from member_tokens where nickname = a.nickname order by added_at asc limit (n - lim + 1));
    end if;
    insert into member_tokens (nickname, device_id, token_hash, added_at)
      values (a.nickname, substr(h, 1, 12), h, now())
      on conflict (nickname, device_id) do update set token_hash = excluded.token_hash, added_at = now();
  end if;
  update accounts set last_login = now() where username_lc = k;
  return jsonb_build_object('r', 'ok', 'nick', a.nickname, 'user', a.username, 'epoch', a.logout_epoch);
end $function$;

-- 5) acct_status: يبقى بيقبل أي جهاز من أجهزة الاسم (مش جهاز واحد)
create or replace function public.acct_status(nick text, tok text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare a accounts; b member_blocks;
begin
  if not exists (select 1 from member_tokens where nickname = nick and token_hash = public._acct_th(tok)) then
    return jsonb_build_object('bound', false);
  end if;
  update member_tokens set added_at = now() where nickname = nick and token_hash = public._acct_th(tok);
  insert into member_seen as s (nickname, seen_at) values (nick, now())
    on conflict (nickname) do update set seen_at = now() where s.seen_at < now() - interval '50 seconds';
  select * into a from accounts where nickname = nick;
  select * into b from member_blocks where nickname = nick and (until_at is null or until_at > now());
  return jsonb_build_object('bound', true, 'has', a.nickname is not null, 'user', a.username, 'epoch', a.logout_epoch,
    'blocked', b.nickname is not null, 'reason', b.reason, 'until', b.until_at);
end $function$;

commit;

-- للرجوع (لو احتاجنا):
--   drop function if exists public._dev_limit();
--   alter table public.member_tokens drop constraint member_tokens_pkey;
--   delete from member_tokens a using member_tokens b where a.nickname=b.nickname and a.ctid>b.ctid;  -- نسيب جهاز واحد
--   alter table public.member_tokens drop column device_id, drop column added_at;
--   alter table public.member_tokens add primary key (nickname);
--   ثم إرجاع تعريفات bind_device و acct_login و acct_status القديمة.
