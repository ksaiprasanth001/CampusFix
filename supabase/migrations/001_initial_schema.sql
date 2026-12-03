-- 001_initial_schema.sql
-- CampusFix Smart Campus Issue Reporting Platform
-- Relational PostgreSQL schema for Supabase

create extension if not exists "pgcrypto";

-- Sequence for human-readable issue numbers (e.g. CF-2026-0001)
create sequence if not exists public.issue_number_seq start 1;

-- 1. Profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  student_id text,
  email text not null unique,
  phone text,
  role text not null default 'student' check (role in ('student', 'staff', 'admin')),
  department text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_department on public.profiles(department);

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

insert into public.categories (name, description) values
  ('Electrical', 'Fans, lights, power outlets, switches, and electrical panels'),
  ('Plumbing', 'Water leaks, taps, washrooms, drainage, and water coolers'),
  ('Cleaning', 'Classroom, corridor, restroom, and lab cleanliness'),
  ('Furniture', 'Desks, chairs, benches, doors, windows, and whiteboards'),
  ('Classroom Equipment', 'Projectors, smart boards, microphones, and AV systems'),
  ('Internet', 'Campus Wi-Fi, LAN ports, and network connectivity'),
  ('Other', 'General campus maintenance or safety concerns')
on conflict (name) do nothing;

-- 3. Issues
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  issue_number text not null unique,
  title text not null check (char_length(trim(title)) between 4 and 120),
  description text not null check (char_length(trim(description)) between 10 and 2000),
  category_id uuid not null references public.categories(id) on delete restrict,
  location_building text not null check (char_length(trim(location_building)) >= 1),
  location_floor text,
  location_room text not null check (char_length(trim(location_room)) >= 1),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'emergency')),
  status text not null default 'open' check (status in ('open', 'under_review', 'assigned', 'in_progress', 'resolved', 'reopened')),
  reported_by uuid not null references public.profiles(id) on delete cascade,
  image_url text,
  assigned_to uuid references public.profiles(id) on delete set null,
  internal_notes text,
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_issues_reported_by on public.issues(reported_by);
create index if not exists idx_issues_assigned_to on public.issues(assigned_to);
create index if not exists idx_issues_status on public.issues(status);
create index if not exists idx_issues_priority on public.issues(priority);
create index if not exists idx_issues_category_id on public.issues(category_id);
create index if not exists idx_issues_created_at on public.issues(created_at desc);

-- 4. Issue History
create table if not exists public.issue_history (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  old_status text,
  new_status text not null check (new_status in ('open', 'under_review', 'assigned', 'in_progress', 'resolved', 'reopened')),
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists idx_issue_history_issue_id on public.issue_history(issue_id, created_at desc);

-- 5. Assignments
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  assigned_to uuid not null references public.profiles(id) on delete restrict,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  department text,
  due_date timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_assignments_issue_id on public.assignments(issue_id, created_at desc);
create index if not exists idx_assignments_assigned_to on public.assignments(assigned_to);

-- 6. Feedback (only for resolved issues, one per student per issue)
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (issue_id, student_id)
);

create index if not exists idx_feedback_issue_id on public.feedback(issue_id);

-- 7. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  issue_id uuid references public.issues(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id, is_read, created_at desc);

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_issues_updated_at on public.issues;
create trigger trg_issues_updated_at
  before update on public.issues
  for each row execute function public.set_updated_at();

-- Auto-generate human-readable issue_number if omitted
create or replace function public.generate_issue_number()
returns trigger
language plpgsql
as $$
begin
  if new.issue_number is null or trim(new.issue_number) = '' then
    new.issue_number := 'CF-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.issue_number_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_issues_issue_number on public.issues;
create trigger trg_issues_issue_number
  before insert on public.issues
  for each row execute function public.generate_issue_number();

-- Auto-create student profile on Supabase Auth signup (never trusts client-supplied role)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();