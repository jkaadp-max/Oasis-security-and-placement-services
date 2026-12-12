-- OASIS shared app-state backup table.
-- Run in Supabase SQL Editor after supabase/schema.sql.
create table if not exists public.oasis_app_state (
  storage_key text primary key,
  value jsonb not null,
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.oasis_app_state enable row level security;
drop policy if exists "admins manage app state" on public.oasis_app_state;
create policy "admins manage app state" on public.oasis_app_state
  for all to authenticated
  using (public.oasis_is_admin())
  with check (public.oasis_is_admin());
grant select, insert, update, delete on public.oasis_app_state to authenticated;
