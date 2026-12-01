-- Lost / Stolen IMEI Reports
create table if not exists public.lost_stolen_reports (
  id uuid primary key default gen_random_uuid(),
  imei text not null,
  imei_valid boolean not null default true,
  report_type text not null check (report_type in ('lost', 'stolen')),
  status text not null default 'pending_review' check (status in ('pending_review', 'verified', 'rejected', 'recovered')),
  area_name text not null,
  gd_number text,
  gd_station text,
  gd_date date,
  gd_summary text,
  risk_score numeric(4, 2) not null default 0.50,
  risk_level text not null default 'medium' check (risk_level in ('low', 'medium', 'high', 'critical')),
  reporter_contact_hint text,
  sync_state text not null default 'synced' check (sync_state in ('synced', 'pending_sync', 'conflict')),
  reviewed_by text,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_imei on public.lost_stolen_reports (imei);
create index if not exists idx_reports_area_created on public.lost_stolen_reports (area_name, created_at desc);
create index if not exists idx_reports_status_created on public.lost_stolen_reports (status, created_at desc);

-- Append-only Audit Trail
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  action text not null,
  actor text not null default 'system',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);

-- Keep updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_reports_updated_at on public.lost_stolen_reports;
create trigger trg_reports_updated_at
before update on public.lost_stolen_reports
for each row
execute function public.set_updated_at();

-- Explicit Data API grants for reports table (kept off anon delete; server route uses service role)
grant usage on schema public to authenticated, service_role;
grant select, insert, update on table public.lost_stolen_reports to authenticated, service_role;
grant select, insert on table public.audit_logs to service_role;
