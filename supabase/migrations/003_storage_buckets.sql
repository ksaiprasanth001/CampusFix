-- 003_storage_buckets.sql
-- Supabase Storage buckets and access policies for issue-images and profile-images

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('issue-images', 'issue-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('profile-images', 'profile-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS for issue-images (folder: <issue_uuid>/<filename>)
drop policy if exists "Authenticated users can upload own issue images" on storage.objects;
create policy "Authenticated users can upload own issue images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'issue-images'
    and exists (
      select 1 from public.issues i
      where i.id::text = (storage.foldername(name))[1]
        and i.reported_by = (select auth.uid())
    )
  );

drop policy if exists "Authorized users can read issue images" on storage.objects;
create policy "Authorized users can read issue images"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'issue-images'
    and (
      private.current_user_role() = 'admin'
      or exists (
        select 1 from public.issues i
        where i.id::text = (storage.foldername(name))[1]
          and (i.reported_by = (select auth.uid()) or i.assigned_to = (select auth.uid()))
      )
    )
  );

-- Storage RLS for profile-images (INSERT + SELECT + UPDATE for upsert)
create policy "Users can upload own profile images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Authenticated users can read profile images"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'profile-images');

create policy "Users can update own profile images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );