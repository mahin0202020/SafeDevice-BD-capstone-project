-- ============================================================
-- SafeDevice BD — Complete Capstone Upgrade Migration (0003)
-- Run AFTER 0001_schema.sql and 0002_reports.sql in Supabase SQL Editor.
-- Idempotent: safe to run more than once.
-- ============================================================

-- 1. Extend profiles
alter table public.profiles
  add column if not exists is_synthetic boolean not null default false;

-- Update auth trigger so phone number from registration metadata is saved automatically
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    nullif(trim(coalesce(new.raw_user_meta_data->>'phone', '')), '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'user')
  on conflict do nothing;

  return new;
end
$$;

-- 2. Extend devices (multi-device support: mobile, laptop, tablet, other)
alter table public.devices
  add column if not exists device_category text not null default 'mobile'
    check (device_category in ('mobile', 'laptop', 'tablet', 'other')),
  add column if not exists serial_hash text,
  add column if not exists serial_last4 text,
  add column if not exists is_synthetic boolean not null default false;

-- 3. Extend lost_reports (lost/stolen type, area/district for location alerts, contact preference)
alter table public.lost_reports
  add column if not exists report_type text not null default 'lost'
    check (report_type in ('lost', 'stolen')),
  add column if not exists incident_area text,
  add column if not exists incident_district text,
  add column if not exists contact_preference text not null default 'in_app'
    check (contact_preference in ('in_app', 'police_only', 'masked_email')),
  add column if not exists is_synthetic boolean not null default false;

-- 4. Extend imei_search_logs (transparent GPS vs approximate location tracking + session id)
alter table public.imei_search_logs
  add column if not exists device_type text not null default 'mobile',
  add column if not exists location_label text,
  add column if not exists location_source text not null default 'none'
    check (location_source in ('gps', 'approximate', 'none')),
  add column if not exists session_id text,
  add column if not exists is_synthetic boolean not null default false;

-- 5. Extend ownership_transfers (support inviting buyer by email + admin verification review)
alter table public.ownership_transfers
  alter column buyer_id drop not null;

alter table public.ownership_transfers
  add column if not exists buyer_email text,
  add column if not exists admin_reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists admin_note text,
  add column if not exists is_synthetic boolean not null default false;

-- 6. Locations reference table (Bangladesh regions for location-based alerts & analytics)
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  area_name text not null,
  district text not null,
  division text not null,
  police_station_hint text,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  unique (area_name, district)
);

alter table public.locations enable row level security;

drop policy if exists locations_read_auth on public.locations;
create policy locations_read_auth
  on public.locations for select
  using (auth.uid() is not null);

drop policy if exists locations_admin_write on public.locations;
create policy locations_admin_write
  on public.locations for all
  using (public.is_admin())
  with check (public.is_admin());

-- Pre-populate standard Bangladesh areas (idempotent)
insert into public.locations (area_name, district, division, police_station_hint) values
  ('Tongi', 'Gazipur', 'Dhaka', 'Tongi East / Tongi West Thana'),
  ('Uttara', 'Dhaka', 'Dhaka', 'Uttara West / Uttara East / Turag Thana'),
  ('Mirpur', 'Dhaka', 'Dhaka', 'Mirpur Model / Pallabi Thana'),
  ('Dhanmondi', 'Dhaka', 'Dhaka', 'Dhanmondi Thana'),
  ('Gulshan', 'Dhaka', 'Dhaka', 'Gulshan Thana'),
  ('Motijheel', 'Dhaka', 'Dhaka', 'Motijheel Thana'),
  ('Mohammadpur', 'Dhaka', 'Dhaka', 'Mohammadpur Thana'),
  ('Narayanganj Sadar', 'Narayanganj', 'Dhaka', 'Narayanganj Sadar Model Thana'),
  ('Agrabad / Kotwali', 'Chattogram', 'Chattogram', 'Double Mooring / Kotwali Thana'),
  ('Zindabazar / Kotwali', 'Sylhet', 'Sylhet', 'Sylhet Kotwali Thana'),
  ('Boalia', 'Rajshahi', 'Rajshahi', 'Boalia Thana'),
  ('Sonadanga', 'Khulna', 'Khulna', 'Sonadanga Thana')
on conflict (area_name, district) do nothing;

-- 7. Additional RLS policies for ownership_transfers & recovery_cases
drop policy if exists transfers_read on public.ownership_transfers;
create policy transfers_read
  on public.ownership_transfers for select
  using (
    seller_id = auth.uid()
    or buyer_id = auth.uid()
    or lower(coalesce(buyer_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or public.is_admin()
  );

drop policy if exists transfers_update_parties_or_admin on public.ownership_transfers;
create policy transfers_update_parties_or_admin
  on public.ownership_transfers for update
  using (
    seller_id = auth.uid()
    or buyer_id = auth.uid()
    or lower(coalesce(buyer_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or public.is_admin()
  );

drop policy if exists recovery_owner_read on public.recovery_cases;
create policy recovery_owner_read
  on public.recovery_cases for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.lost_reports r
      where r.id = report_id and r.reporter_id = auth.uid()
    )
  );

-- 8. Helpful indexes
create index if not exists idx_lost_reports_area_district
  on public.lost_reports (incident_district, incident_area);
create index if not exists idx_imei_search_logs_created
  on public.imei_search_logs (created_at desc);
create index if not exists idx_ownership_transfers_buyer_email
  on public.ownership_transfers (lower(buyer_email));
