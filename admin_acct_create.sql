-- admin_acct_create — الأدمن يعمل حساب لطالب مش مسجل (١٧ ديسمبر ٢٠٢٦)
-- ⚠️ مفيش تنفيذ على اللايف قبل موافقة مصطفى.
-- نفس قواعد التسجيل بالظبط + نفس الهاش (crypt/gen_salt) + must_change = true.
-- مفيش ربط جهاز هنا: الطالب بيربط جهازه أول ما يدخل (acct_login بيعملها لوحده).
create or replace function public.admin_acct_create(p_nick text, p_user text, p_pass text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  nn text := btrim(coalesce(p_nick, ''));
  k text := public._acct_ukey(p_user);
  today_n int;
begin
  if not public._acct_is_admin() then return 'denied'; end if;

  if char_length(nn) < 2 or char_length(nn) > 30 then return 'bad_nick'; end if;
  if k !~ '^[a-z0-9_.]{3,20}$' then return 'bad_user'; end if;
  if p_pass is null or char_length(p_pass) < 6 or char_length(p_pass) > 64 then return 'bad_pass'; end if;

  if exists (select 1 from accounts where username_lc = k) then return 'user_taken'; end if;
  if exists (select 1 from accounts where nickname = nn) then return 'nick_has_account'; end if;

  -- حد أقصى ٣٠ حساب في اليوم (حماية لو حد عرف يستخدم اللوحة)
  select count(*) into today_n from accounts where created_at::date = current_date;
  if today_n >= 30 then return 'limit'; end if;

  begin
    insert into accounts (username_lc, username, nickname, pass_hash, last_login, must_change)
    values (k, k, nn, crypt(p_pass, gen_salt('bf', 8)), null, true);
  exception when unique_violation then
    return 'user_taken';
  end;

  return 'ok';
end $$;

revoke all on function public.admin_acct_create(text, text, text) from public, anon;
grant execute on function public.admin_acct_create(text, text, text) to authenticated;

-- ===== تعديل يوزر حساب موجود + تصفير محاولات القفل القديمة =====
-- نفس الدالة الموجودة بالظبط، بزيادة سطر واحد: مسح صف login_attempts القديم
-- (المفتاح username_lc) بعد تغيير اليوزر، عشان محاولات القفل القديمة متفضلش معلّقة.
create or replace function public.admin_acct_set_username(n text, u text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  k text := public._acct_ukey(u);
  old_k text;
begin
  if not public._acct_is_admin() then return 'denied'; end if;
  if k !~ '^[a-z0-9_.]{3,20}$' then return 'bad_user'; end if;
  if not exists (select 1 from accounts where nickname = n) then return 'noacct'; end if;
  if exists (select 1 from accounts where username_lc = k and nickname <> n) then return 'user_taken'; end if;

  select username_lc into old_k from accounts where nickname = n;

  update accounts set username_lc = k, username = k where nickname = n;

  if old_k is not null and old_k <> k then
    delete from login_attempts where username_lc = old_k;
  end if;

  return 'ok';
end $$;
