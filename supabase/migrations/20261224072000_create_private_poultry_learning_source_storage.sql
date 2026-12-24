insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('poultry-learning-sources', 'poultry-learning-sources', false, 8388608, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 8388608, allowed_mime_types = array['application/pdf'];

drop policy if exists "Users can upload their own poultry learning sources" on storage.objects;
create policy "Users can upload their own poultry learning sources"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'poultry-learning-sources'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can read their own poultry learning sources" on storage.objects;
create policy "Users can read their own poultry learning sources"
on storage.objects for select to authenticated
using (
  bucket_id = 'poultry-learning-sources'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can delete their own poultry learning sources" on storage.objects;
create policy "Users can delete their own poultry learning sources"
on storage.objects for delete to authenticated
using (
  bucket_id = 'poultry-learning-sources'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
