-- OASIS private storage for scanned office documents.
-- Run in Supabase SQL Editor after the base schema and cloud-state migration.
insert into storage.buckets (id, name, public, file_size_limit)
values ('oasis-office-files', 'oasis-office-files', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;

drop policy if exists "OASIS admins upload office files" on storage.objects;
create policy "OASIS admins upload office files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'oasis-office-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.oasis_is_admin()
);

drop policy if exists "OASIS admins read office files" on storage.objects;
create policy "OASIS admins read office files"
on storage.objects for select to authenticated
using (
  bucket_id = 'oasis-office-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.oasis_is_admin()
);

drop policy if exists "OASIS admins update office files" on storage.objects;
create policy "OASIS admins update office files"
on storage.objects for update to authenticated
using (
  bucket_id = 'oasis-office-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.oasis_is_admin()
)
with check (
  bucket_id = 'oasis-office-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.oasis_is_admin()
);
