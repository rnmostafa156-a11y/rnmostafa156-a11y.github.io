-- gate33-pay-status.sql
-- علامة دفع لكل حساب (للوحة الأدمن بس). مفيش أي تعديل على أي جدول موجود.
-- المفتاح = اليوزر الفريد (user handle) عشان العلامة تفضل مع الطالب لو غيّر اسمه الظاهر.
-- الحسابات اللي من غير يوزر: المفتاح بيبقى n:<الاسم الظاهر>.
-- آمن يتنفّذ أكتر من مرة.

create table if not exists public.pay_status (
  handle     text primary key,
  nick       text,
  paid       boolean not null default false,
  paid_at    timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.pay_status enable row level security;
revoke all on public.pay_status from public, anon, authenticated;

-- قائمة الحالات للأدمن
create or replace function public.pay_list()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare out jsonb;
begin
  if not public._lock_admin() then return jsonb_build_object('denied', true); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'handle', p.handle, 'nick', p.nick, 'paid', p.paid,
           'paid_at', p.paid_at, 'updated_at', p.updated_at
         ) order by p.handle), '[]'::jsonb)
    into out
    from public.pay_status p;
  return out;
end $function$;

-- تبديل الحالة: p_handle = u:<اليوزر> أو n:<الاسم>، و p_nick للعرض بس
create or replace function public.pay_set(p_handle text, p_paid boolean, p_nick text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare h text := lower(btrim(coalesce(p_handle, '')));
        nm text := nullif(btrim(coalesce(p_nick, '')), '');
        at timestamptz;
begin
  if not public._lock_admin() then return jsonb_build_object('denied', true); end if;
  if h = '' then return jsonb_build_object('r', 'bad'); end if;
  at := case when p_paid then now() else null end;
  insert into public.pay_status(handle, nick, paid, paid_at, updated_at)
  values (h, nm, coalesce(p_paid, false), at, now())
  on conflict (handle) do update
    set nick = coalesce(excluded.nick, public.pay_status.nick),
        paid = excluded.paid,
        paid_at = case when excluded.paid then coalesce(public.pay_status.paid_at, excluded.paid_at) else null end,
        updated_at = now()
  returning paid_at into at;
  return jsonb_build_object('r', 'ok', 'paid_at', at);
end $function$;

revoke all on function public.pay_list() from public, anon, authenticated;
revoke all on function public.pay_set(text, boolean, text) from public, anon, authenticated;
grant execute on function public.pay_list() to authenticated;
grant execute on function public.pay_set(text, boolean, text) to authenticated;
