-- test_messages.sql
-- جدول تجريبي للتجربة بس. شغّله مرة واحدة في Supabase -> SQL Editor.
-- مش بيلمس أي جدول من جداول التطبيق ولا بيانات الطلبة.

create table if not exists public.test_messages (
  id          bigint generated always as identity primary key,
  nickname    text        not null,
  body        text        not null,
  kind        text        not null default 'text',
  created_at  timestamptz not null default now()
);

alter table public.test_messages enable row level security;

drop policy if exists test_messages_read   on public.test_messages;
drop policy if exists test_messages_insert on public.test_messages;

create policy test_messages_read   on public.test_messages for select using (true);
create policy test_messages_insert on public.test_messages for insert with check (true);

-- للمسح بعد التجربة: شيل علامة -- من السطر اللي تحت وشغّله
-- drop table if exists public.test_messages;
