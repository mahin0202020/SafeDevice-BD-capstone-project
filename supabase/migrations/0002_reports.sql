-- Stage 3: extra columns for lost reports. Run once in Supabase SQL Editor.
alter table lost_reports add column if not exists police_station_name text;
alter table lost_reports add column if not exists gd_screening jsonb;  -- screening summary only; the GD PDF itself is never stored
