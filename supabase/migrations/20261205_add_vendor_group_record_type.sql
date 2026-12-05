-- Add vendor group and worker arrival records to OASIS shared records.
alter table public.oasis_records drop constraint if exists oasis_records_record_type_check;
alter table public.oasis_records add constraint oasis_records_record_type_check
check (record_type in ('daybook','ledger','client','document','post','settings','worker','vendor_group'));
