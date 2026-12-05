-- Add Worker Records to the shared OASIS records table.
-- Run this once in the existing OASIS12 Supabase project after the original schema.
alter table public.oasis_records
  drop constraint if exists oasis_records_record_type_check;

alter table public.oasis_records
  add constraint oasis_records_record_type_check
  check (record_type in ('daybook','ledger','client','document','post','settings','worker'));
