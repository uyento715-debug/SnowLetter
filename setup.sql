-- SNOWLETTER — fresh Supabase database setup
-- Run once in the NEW Supabase project: SQL Editor > New query.
-- This table is intentionally public: letters can be read by all visitors.
-- Anonymous visitors can INSERT and SELECT only; no public UPDATE/DELETE.

create extension if not exists pgcrypto;

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  sender text not null,
  message text not null,
  recipient text not null default '',
  theme text not null default 'champagne',
  anonymous boolean not null default true,
  created_at timestamptz not null default now(),
  constraint wishes_sender_length check (char_length(trim(sender)) between 1 and 40),
  constraint wishes_message_length check (char_length(trim(message)) between 1 and 500)
);

alter table public.wishes add column if not exists recipient text not null default '';
alter table public.wishes add column if not exists theme text not null default 'champagne';
alter table public.wishes add column if not exists anonymous boolean not null default true;

do $$ begin
  alter table public.wishes add constraint wishes_recipient_length check (char_length(recipient) <= 50);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.wishes add constraint wishes_theme_allowed check (theme in ('champagne','emerald','midnight','berry','snow','rose'));
exception when duplicate_object then null; end $$;

alter table public.wishes enable row level security;

revoke all on table public.wishes from anon, authenticated;
grant select, insert on table public.wishes to anon, authenticated;

drop policy if exists "Public can read Snowletter wishes" on public.wishes;
create policy "Public can read Snowletter wishes"
on public.wishes for select
to anon, authenticated
using (true);

drop policy if exists "Public can add Snowletter wishes" on public.wishes;
create policy "Public can add Snowletter wishes"
on public.wishes for insert
to anon, authenticated
with check (
  char_length(trim(sender)) between 1 and 40
  and char_length(trim(message)) between 1 and 220
  and char_length(recipient) <= 50
  and theme in ('champagne','emerald','midnight','berry','snow','rose')
);

-- Enable Supabase Realtime for this table.
do $$
begin
  alter publication supabase_realtime add table public.wishes;
exception
  when duplicate_object then
    null;
  when undefined_object then
    raise notice 'supabase_realtime publication missing; enable wishes in Dashboard > Database > Publications.';
end $$;


-- Shared decorations placed by visitors around the Christmas tree.
create table if not exists public.decorations (
  id uuid primary key default gen_random_uuid(),
  item_type text not null,
  label text not null,
  color text not null default '#b9233d',
  accessory text not null default 'none',
  spot text not null default 'front-center',
  sparkle boolean not null default true,
  created_at timestamptz not null default now(),
  constraint decorations_type check (item_type in ('gift','snowman','cake','doll','teddy','candy','star','ornament')),
  constraint decorations_label_length check (char_length(trim(label)) between 1 and 24),
  constraint decorations_color check (color ~ '^#[0-9A-Fa-f]{6}$'),
  constraint decorations_accessory check (accessory in ('none','bow','hat','scarf','stars')),
  constraint decorations_spot check (spot in ('front-left','front-center','front-right','back-left','back-right'))
);

alter table public.decorations enable row level security;
revoke all on table public.decorations from anon, authenticated;
grant select, insert on table public.decorations to anon, authenticated;
drop policy if exists "Public can read Snowletter decorations" on public.decorations;
create policy "Public can read Snowletter decorations" on public.decorations
for select to anon, authenticated using (true);
drop policy if exists "Public can add Snowletter decorations" on public.decorations;
create policy "Public can add Snowletter decorations" on public.decorations
for insert to anon, authenticated with check (
  item_type in ('gift','snowman','cake','doll','teddy','candy','star','ornament')
  and char_length(trim(label)) between 1 and 24
  and color ~ '^#[0-9A-Fa-f]{6}$'
  and accessory in ('none','bow','hat','scarf','stars')
  and spot in ('front-left','front-center','front-right','back-left','back-right')
);
do $$
begin
  alter publication supabase_realtime add table public.decorations;
exception when duplicate_object then null;
when undefined_object then raise notice 'Enable decorations in Dashboard > Database > Publications.';
end $$;
