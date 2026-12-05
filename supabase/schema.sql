-- OASIS AI shared multi-admin foundation (Supabase / PostgreSQL)
-- Run only in a new Supabase project. Disable public sign-ups and invite exactly
-- the three approved administrator email addresses from the Supabase dashboard.

create table if not exists public.oasis_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'OASIS Administrator',
  role text not null default 'admin' check (role = 'admin'),
  created_at timestamptz not null default now()
);

-- Invite-only: each invited auth user receives an administrator profile.
create or replace function public.oasis_create_admin_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.oasis_profiles (user_id, display_name, role)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), 'OASIS Administrator'), 'admin')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists oasis_auth_user_profile on auth.users;
create trigger oasis_auth_user_profile
after insert on auth.users
for each row execute procedure public.oasis_create_admin_profile();

create table if not exists public.oasis_records (
  id uuid primary key default gen_random_uuid(),
  record_type text not null check (record_type in ('daybook','ledger','client','document','post','settings','worker','vendor_group','vendor_ledger','vendor_bill')),
  payload jsonb not null default '{}'::jsonb,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.oasis_team_chat (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 4000),
  sender_id uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.oasis_audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id uuid,
  action text not null,
  actor_id uuid,
  occurred_at timestamptz not null default now(),
  details jsonb not null default '{}'::jsonb
);

create or replace function public.oasis_is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.oasis_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'admin'
  );
$$;

alter table public.oasis_profiles enable row level security;
alter table public.oasis_records enable row level security;
alter table public.oasis_team_chat enable row level security;
alter table public.oasis_audit_log enable row level security;

drop policy if exists "admins read profiles" on public.oasis_profiles;
create policy "admins read profiles" on public.oasis_profiles for select to authenticated using (public.oasis_is_admin());
drop policy if exists "admins update profiles" on public.oasis_profiles;
create policy "admins update profiles" on public.oasis_profiles for update to authenticated using (public.oasis_is_admin()) with check (public.oasis_is_admin());

drop policy if exists "admins manage shared records" on public.oasis_records;
create policy "admins manage shared records" on public.oasis_records for all to authenticated using (public.oasis_is_admin()) with check (public.oasis_is_admin());

drop policy if exists "admins manage team chat" on public.oasis_team_chat;
create policy "admins manage team chat" on public.oasis_team_chat for all to authenticated using (public.oasis_is_admin()) with check (public.oasis_is_admin());

drop policy if exists "admins read audit log" on public.oasis_audit_log;
create policy "admins read audit log" on public.oasis_audit_log for select to authenticated using (public.oasis_is_admin());

create or replace function public.oasis_audit_record_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.oasis_audit_log(table_name, record_id, action, actor_id, details)
  values (
    tg_table_name,
    coalesce(new.id, old.id),
    tg_op,
    (select auth.uid()),
    case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists oasis_records_audit on public.oasis_records;
create trigger oasis_records_audit
after insert or update or delete on public.oasis_records
for each row execute procedure public.oasis_audit_record_change();

create index if not exists oasis_records_type_updated_idx on public.oasis_records(record_type, updated_at desc);
create index if not exists oasis_chat_created_idx on public.oasis_team_chat(created_at desc);

grant usage on schema public to authenticated;
grant select, update on public.oasis_profiles to authenticated;
grant select, insert, update, delete on public.oasis_records to authenticated;
grant select, insert, delete on public.oasis_team_chat to authenticated;
grant select on public.oasis_audit_log to authenticated;
