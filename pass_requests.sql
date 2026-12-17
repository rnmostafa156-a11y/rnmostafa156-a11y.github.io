-- pass_requests — طلبات استرجاع كلمة السر (١٧ ديسمبر ٢٠٢٦)
-- ⚠️ مفيش تنفيذ على اللايف قبل موافقة مصطفى. ده مجرد الملف المقترح.
create table if not exists public.pass_requests (
  id uuid primary key default gen_random_uuid(),
  who text not null check (char_length(who) between 2 and 40),
  created_at timestamptz not null default now(),
  done boolean not null default false
);
create index if not exists pass_requests_open_idx on public.pass_requests (done, created_at desc);
-- طلب واحد مفتوح لكل اسم (يمنع التكرار)
create unique index if not exists pass_requests_one_open on public.pass_requests (lower(who)) where done = false;

alter table public.pass_requests enable row level security;

-- الطالب (anon) يقدر يكتب طلب بس، ومش يقدر يقرا ولا يعدّل
drop policy if exists pass_requests_insert on public.pass_requests;
create policy pass_requests_insert on public.pass_requests
  for insert to anon, authenticated with check (done = false);

-- الأدمن بس يقرا ويعدّل
drop policy if exists pass_requests_admin on public.pass_requests;
create policy pass_requests_admin on public.pass_requests
  for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'mostfayasserali@gmail.com');

drop policy if exists pass_requests_admin_upd on public.pass_requests;
create policy pass_requests_admin_upd on public.pass_requests
  for update to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'mostfayasserali@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'mostfayasserali@gmail.com');

-- ملاحظة: الطالب بيستخدم anon key، فالإدخال مفتوح (زي أي فورم). الحماية: حد أقصى للطول،
-- طلب مفتوح واحد لكل اسم، ومفيش قراءة للطلاب خالص.
