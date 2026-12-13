insert into storage.buckets (id, name, public)
values ('nomore-vault', 'nomore-vault', false)
on conflict (id) do update set public = false;

drop policy if exists "Users can upload own vault objects" on storage.objects;
create policy "Users can upload own vault objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'nomore-vault'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "Users can view own vault objects" on storage.objects;
create policy "Users can view own vault objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'nomore-vault'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "Users can update own vault objects" on storage.objects;
create policy "Users can update own vault objects"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'nomore-vault'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "Users can delete own vault objects" on storage.objects;
create policy "Users can delete own vault objects"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'nomore-vault'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
