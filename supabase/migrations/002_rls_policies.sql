-- 002_rls_policies.sql
-- Row Level Security (RLS) policies for all CampusFix tables
-- Uses TO authenticated + (select auth.uid()) + helper role lookup on public.profiles

-- Private helper schema for role checks (avoids infinite recursion on profiles RLS)
create schema if not exists private;

create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = (select auth.uid()) limit 1;
$$;

create or replace function private.current_user_department()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select department from public.profiles where id = (select auth.uid()) limit 1;
$$;

revoke all on schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.current_user_role() to authenticated;
grant execute on function private.current_user_department() to authenticated;

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.issues enable row level security;
alter table public.issue_history enable row level security;
alter table public.assignments enable row level security;
alter table public.feedback enable row level security;
alter table public.notifications enable row level security;

-- PROFILES
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Staff and admins can view profiles"
  on public.profiles for select
  to authenticated
  using (private.current_user_role() in ('staff', 'admin'));

create policy "Users can update own permitted profile fields"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

create policy "Admins can manage all profiles"
  on public.profiles for all
  to authenticated
  using (private.current_user_role() = 'admin')
  with check (private.current_user_role() = 'admin');

-- CATEGORIES
create policy "Authenticated users can read categories"
  on public.categories for select
  to authenticated
  using (true);

create policy "Admins can manage categories"
  on public.categories for all
  to authenticated
  using (private.current_user_role() = 'admin')
  with check (private.current_user_role() = 'admin');

-- ISSUES
create policy "Students can view own issues"
  on public.issues for select
  to authenticated
  using (reported_by = (select auth.uid()));

create policy "Staff can view assigned or department issues"
  on public.issues for select
  to authenticated
  using (
    private.current_user_role() = 'staff'
    and (
      assigned_to = (select auth.uid())
      or exists (
        select 1 from public.assignments a
        where a.issue_id = issues.id
          and (a.assigned_to = (select auth.uid()) or a.department = private.current_user_department())
      )
    )
  );

create policy "Admins can view all issues"
  on public.issues for select
  to authenticated
  using (private.current_user_role() = 'admin');

create policy "Students can create issues for themselves"
  on public.issues for insert
  to authenticated
  with check (
    reported_by = (select auth.uid())
    and status = 'open'
    and assigned_to is null
  );

create policy "Students can reopen own resolved issues"
  on public.issues for update
  to authenticated
  using (reported_by = (select auth.uid()) and status = 'resolved')
  with check (reported_by = (select auth.uid()) and status = 'reopened');

create policy "Staff can update assigned issues"
  on public.issues for update
  to authenticated
  using (
    private.current_user_role() = 'staff'
    and assigned_to = (select auth.uid())
  )
  with check (
    private.current_user_role() = 'staff'
    and assigned_to = (select auth.uid())
  );

create policy "Admins can manage all issues"
  on public.issues for all
  to authenticated
  using (private.current_user_role() = 'admin')
  with check (private.current_user_role() = 'admin');

-- ISSUE HISTORY
create policy "Authorized users can view issue history"
  on public.issue_history for select
  to authenticated
  using (
    private.current_user_role() = 'admin'
    or exists (
      select 1 from public.issues i
      where i.id = issue_history.issue_id
        and (i.reported_by = (select auth.uid()) or i.assigned_to = (select auth.uid()))
    )
  );

create policy "Authorized users can insert issue history"
  on public.issue_history for insert
  to authenticated
  with check (
    updated_by = (select auth.uid())
    and (
      private.current_user_role() = 'admin'
      or exists (
        select 1 from public.issues i
        where i.id = issue_history.issue_id
          and (
            i.assigned_to = (select auth.uid())
            or (i.reported_by = (select auth.uid()) and new_status in ('open', 'reopened'))
          )
      )
    )
  );

-- ASSIGNMENTS
create policy "Staff can view own assignments and admins view all"
  on public.assignments for select
  to authenticated
  using (
    private.current_user_role() = 'admin'
    or assigned_to = (select auth.uid())
    or exists (
      select 1 from public.issues i
      where i.id = assignments.issue_id and i.reported_by = (select auth.uid())
    )
  );

create policy "Admins can manage assignments"
  on public.assignments for all
  to authenticated
  using (private.current_user_role() = 'admin')
  with check (private.current_user_role() = 'admin');

-- FEEDBACK
create policy "Students can view own feedback and staff/admin view authorized"
  on public.feedback for select
  to authenticated
  using (
    student_id = (select auth.uid())
    or private.current_user_role() = 'admin'
    or exists (
      select 1 from public.issues i
      where i.id = feedback.issue_id and i.assigned_to = (select auth.uid())
    )
  );

create policy "Students can submit feedback for own resolved issues"
  on public.feedback for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and exists (
      select 1 from public.issues i
      where i.id = feedback.issue_id
        and i.reported_by = (select auth.uid())
        and i.status in ('resolved', 'reopened')
    )
  );

-- NOTIFICATIONS
create policy "Users can view own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can mark own notifications read"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Admins can manage notifications"
  on public.notifications for all
  to authenticated
  using (private.current_user_role() = 'admin')
  with check (private.current_user_role() = 'admin');