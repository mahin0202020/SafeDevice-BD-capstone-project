-- Stage 7: structured thanas with coordinates, consented location on IMEI checks, demo flag, phone at signup.
alter table police_stations add column if not exists lat numeric(8,5);
alter table police_stations add column if not exists lon numeric(8,5);
create unique index if not exists police_stations_name_district_key on police_stations (name, district);
drop policy if exists stations_read on police_stations;
create policy stations_read on police_stations for select using (auth.uid() is not null);  -- name/area only; phone is shown with a "not verified" label unless verified

alter table imei_search_logs add column if not exists lat numeric(6,3);   -- rounded to ~1 km, stored only if the user allowed location
alter table imei_search_logs add column if not exists lon numeric(6,3);
alter table imei_search_logs add column if not exists location_shared boolean not null default false;
alter table profiles add column if not exists is_demo boolean not null default false;
create index if not exists lost_reports_station_idx on lost_reports (police_station_id);

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, phone) values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  insert into user_roles (user_id, role) values (new.id, 'user');
  return new;
end $$;
