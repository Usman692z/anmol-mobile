-- Product photos: public bucket, only admins can add/replace/delete files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "products admin insert" on storage.objects;
drop policy if exists "products admin update" on storage.objects;
drop policy if exists "products admin delete" on storage.objects;
create policy "products admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());
create policy "products admin update" on storage.objects for update to authenticated
  using (bucket_id = 'products' and public.is_admin());
create policy "products admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());
