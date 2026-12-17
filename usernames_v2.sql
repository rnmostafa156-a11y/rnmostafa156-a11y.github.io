-- ===== اليوزرات (v2) — ١٧ ديسمبر ٢٠٢٦ =====
-- ⚠️ مفيش تنفيذ على اللايف قبل موافقة مصطفى. كل ده إضافات + نفس الدوال بمنطق جديد.

-- ١) عمود واحد جديد: الحساب اتعمل من الأدمن لسه من غير باسورد
alter table public.accounts add column if not exists must_set_pass boolean not null default false;

-- ٢) الأدمن بيعمل الحساب باليوزر بس (مفيش باسورد مؤقت ولا عرض)
create or replace function public.admin_acct_create(p_nick text, p_user text, p_pass text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  nn text := btrim(coalesce(p_nick, ''));
  k text := public._acct_ukey(p_user);
  today_n int;
begin
  if not public._acct_is_admin() then return 'denied'; end if;
  if char_length(nn) < 2 or char_length(nn) > 30 then return 'bad_nick'; end if;
  if k !~ '^[a-z0-9_.]{3,20}$' then return 'bad_user'; end if;
  if exists (select 1 from accounts where username_lc = k) then return 'user_taken'; end if;
  if exists (select 1 from accounts where nickname = nn) then return 'nick_has_account'; end if;
  select count(*) into today_n from accounts where created_at::date = current_date;
  if today_n >= 30 then return 'limit'; end if;
  begin
    insert into accounts (username_lc, username, nickname, pass_hash, last_login, must_change, must_set_pass)
    values (k, k, nn, crypt(encode(gen_random_bytes(18),'hex'), gen_salt('bf', 8)), null, true, true);
  exception when unique_violation then return 'user_taken';
  end;
  return 'ok';
end $$;

-- ٣) الدخول: لو الحساب لسه من غير باسورد، رسالة واضحة وبدون أي محاولة فاشلة
create or replace function public.acct_login(uname text, pass text, tok text)
returns jsonb language plpgsql security definer as $$
declare k text := public._acct_ukey(uname); v text; a accounts; h text := public._acct_th(tok);
        la login_attempts; n int; lim int := public._dev_limit();
begin
  if tok is null or char_length(tok) < 16 then return jsonb_build_object('r', 'bad'); end if;
  select * into a from accounts where username_lc = k;
  if found and a.must_set_pass then return jsonb_build_object('r', 'no_pass'); end if;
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
end $$;

-- ٤) الطالب بيحط أول باسورد من جهازه المربوط (من غير باسورد قديم)
create or replace function public.acct_set_first_pass(uname text, tok text, new_pass text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare k text := public._acct_ukey(uname); a accounts;
begin
  if new_pass is null or char_length(new_pass) < 6 or char_length(new_pass) > 64 then return 'bad_pass'; end if;
  select * into a from accounts where username_lc = k;
  if not found then return 'noacct'; end if;
  if not a.must_set_pass then return 'has_pass'; end if;
  if not exists (select 1 from member_tokens where nickname = a.nickname and token_hash = public._acct_th(tok)) then
    return 'denied';
  end if;
  update accounts set pass_hash = crypt(new_pass, gen_salt('bf', 8)), must_set_pass = false, must_change = false
   where username_lc = k;
  delete from login_attempts where username_lc = k;
  return 'ok';
end $$;

-- ٥) acct_status: يقول للكارت إن الحساب لسه من غير باسورد
create or replace function public.acct_status(nick text, tok text)
returns jsonb language plpgsql security definer as $$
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
    'must_set', coalesce(a.must_set_pass, false),
    'blocked', b.nickname is not null, 'reason', b.reason, 'until', b.until_at);
end $$;
