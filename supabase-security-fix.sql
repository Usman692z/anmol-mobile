-- ================================================================
--   ANMOL MOBILE — SECURITY FIX (admin-only writes)
--   Run once in: Supabase Dashboard → SQL Editor → New Query
--
--   Before: any logged-in user (incl. anyone who signs up) could
--           edit/delete products, orders, customers, banners, photos.
--   After:  only users listed in public.admins can.
--
--   1. Replace ADMIN_EMAIL_HERE below with your admin login email.
--   2. Run the whole file.
--   3. Keep "Allow new users to sign up" ON: the new store's customers sign in
--      with an email code. That's safe now — admin rights come only from public.admins.
-- ================================================================

-- Admin list + helper
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
-- no policies on admins: clients can't read or edit it

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

insert into public.admins (user_id)
select id from auth.users where email = 'ADMIN_EMAIL_HERE'
on conflict do nothing;

do $$ begin
  if not exists (select 1 from public.admins) then
    raise exception 'No admin added: ADMIN_EMAIL_HERE does not match any user in Authentication → Users';
  end if;
end $$;

-- Drop every existing policy on the app tables (live names may differ from the schema file)
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('products','orders','customers','banners')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.products  enable row level security;
alter table public.orders    enable row level security;
alter table public.customers enable row level security;
alter table public.banners   enable row level security;

-- Public: read catalogue, place orders (WhatsApp checkout logging)
create policy "public read products" on public.products for select using (true);
create policy "public read banners"  on public.banners  for select using (true);
create policy "public insert orders" on public.orders   for insert with check (true);

-- Admin only: everything else
create policy "admin products"  on public.products  for all using (public.is_admin()) with check (public.is_admin());
create policy "admin orders"    on public.orders    for all using (public.is_admin()) with check (public.is_admin());
create policy "admin customers" on public.customers for all using (public.is_admin()) with check (public.is_admin());
create policy "admin banners"   on public.banners   for all using (public.is_admin()) with check (public.is_admin());

-- Storage bucket "products" (product photos): public read, admin-only write
do $$ declare r record; begin
  for r in select policyname from pg_policies
           where schemaname = 'storage' and tablename = 'objects'
             and (coalesce(qual,'') || coalesce(with_check,'')) ilike '%products%'
  loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;
end $$;

create policy "public read product photos" on storage.objects for select
  using (bucket_id = 'products');
create policy "admin insert product photos" on storage.objects for insert
  with check (bucket_id = 'products' and public.is_admin());
create policy "admin update product photos" on storage.objects for update
  using (bucket_id = 'products' and public.is_admin());
create policy "admin delete product photos" on storage.objects for delete
  using (bucket_id = 'products' and public.is_admin());

-- Check: anyone here you don't recognise signed up while signups were open → delete them in Authentication → Users
select u.email, u.created_at, (a.user_id is not null) as is_admin
from auth.users u left join public.admins a on a.user_id = u.id
order by u.created_at;
