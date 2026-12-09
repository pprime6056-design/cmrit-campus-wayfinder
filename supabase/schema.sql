-- CMRIT Campus Wayfinder: Issue Reporting & Admin Resolution Schema (Supabase / Postgres)
-- Recommended Auth settings in Supabase Dashboard:
--   1. Authentication -> Sign In / Providers -> Email -> Disable "Allow new users to sign up"
--   2. Authentication -> Users -> Add user -> pprime6056@gmail.com (check "Auto Confirm User")

create table if not exists public.campus_issues (
  id uuid primary key default gen_random_uuid(),
  location_id text,
  location_name text not null check (char_length(trim(location_name)) between 2 and 80),
  floor_label text check (floor_label is null or char_length(floor_label) <= 24),
  room_or_area text check (room_or_area is null or char_length(room_or_area) <= 80),
  map_x real,
  map_y real,
  category text not null check (
    category in ('electrical_av', 'lab_wifi', 'cleanliness', 'pathway_safety', 'map_info', 'other')
  ),
  urgency text not null default 'normal' check (urgency in ('low', 'normal', 'urgent')),
  title text not null check (char_length(trim(title)) between 3 and 100),
  description text not null check (char_length(trim(description)) between 5 and 600),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  confirm_count integer not null default 1 check (confirm_count >= 1),
  admin_note text check (admin_note is null or char_length(admin_note) <= 400),
  public_alert boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_campus_issues_status_created
  on public.campus_issues (status, created_at desc);

create index if not exists idx_campus_issues_location
  on public.campus_issues (location_id);

-- Automatically update timestamps and resolved_at
create or replace function public.handle_campus_issue_timestamps()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  if new.status = 'resolved' and (old.status is distinct from 'resolved') then
    new.resolved_at := coalesce(new.resolved_at, now());
    new.public_alert := false;
  elsif new.status <> 'resolved' then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_campus_issue_timestamps on public.campus_issues;
create trigger trg_campus_issue_timestamps
  before update on public.campus_issues
  for each row
  execute function public.handle_campus_issue_timestamps();

-- Enable Row-Level Security
alter table public.campus_issues enable row level security;

-- Ensure Data API access for anon & authenticated (controlled strictly by RLS policies below)
grant select, insert on table public.campus_issues to anon, authenticated;
grant update, delete on table public.campus_issues to authenticated;

-- 1. Anyone can read non-PII campus issues (no personal fields exist on the table)
drop policy if exists "Public can view campus issues" on public.campus_issues;
create policy "Public can view campus issues"
  on public.campus_issues
  for select
  to anon, authenticated
  using (true);

-- 2. Anyone can submit a new issue, forced to start open with zero admin overrides
drop policy if exists "Public can submit new campus issues" on public.campus_issues;
create policy "Public can submit new campus issues"
  on public.campus_issues
  for insert
  to anon, authenticated
  with check (
    status = 'open'
    and confirm_count = 1
    and admin_note is null
    and public_alert = false
  );

-- 3. Only designated Campus Admin can update status, admin_note, or public_alert
drop policy if exists "Admin can update campus issues" on public.campus_issues;
create policy "Admin can update campus issues"
  on public.campus_issues
  for update
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous'))::boolean, false) = false
    and (
      (((select auth.jwt()) -> 'app_metadata' ->> 'role')) = 'admin'
      or lower(coalesce(((select auth.jwt()) ->> 'email'), '')) = 'pprime6056@gmail.com'
    )
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous'))::boolean, false) = false
    and (
      (((select auth.jwt()) -> 'app_metadata' ->> 'role')) = 'admin'
      or lower(coalesce(((select auth.jwt()) ->> 'email'), '')) = 'pprime6056@gmail.com'
    )
  );

-- 4. Only designated Campus Admin can delete spam/invalid reports
drop policy if exists "Admin can delete campus issues" on public.campus_issues;
create policy "Admin can delete campus issues"
  on public.campus_issues
  for delete
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous'))::boolean, false) = false
    and (
      (((select auth.jwt()) -> 'app_metadata' ->> 'role')) = 'admin'
      or lower(coalesce(((select auth.jwt()) ->> 'email'), '')) = 'pprime6056@gmail.com'
    )
  );

-- Safe RPC so users can tap "+1 Same issue" without direct UPDATE permissions
create or replace function public.confirm_campus_issue(issue_uuid uuid)
returns public.campus_issues
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_row public.campus_issues;
begin
  update public.campus_issues
  set confirm_count = confirm_count + 1
  where id = issue_uuid
    and status <> 'resolved'
  returning * into updated_row;

  if not found then
    raise exception 'Issue not found or already resolved';
  end if;

  return updated_row;
end;
$$;

revoke all on function public.confirm_campus_issue(uuid) from public;
grant execute on function public.confirm_campus_issue(uuid) to anon, authenticated;

-- Enable live sync (Supabase Realtime)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'campus_issues'
  ) then
    alter publication supabase_realtime add table public.campus_issues;
  end if;
end $$;
