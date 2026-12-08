-- ================================================================
--   ANMOL MOBILE — NEW STORE SCHEMA (Phase 0)
--   Lives in its own schema `shop`, so the old site's public.* tables keep working
--   until cutover. Self-contained: creates public.admins/is_admin if missing
--   (same definitions as supabase-security-fix.sql).
--
--   Run: Supabase Dashboard → SQL Editor → paste → Run
--   Then: Project Settings → API (Data API) → Exposed schemas → add `shop`
-- ================================================================

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create schema if not exists shop;

create or replace function shop.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- Catalogue ----------
create table shop.categories (
  id         bigint generated always as identity primary key,
  slug       text not null unique,
  name       text not null,
  icon       text,   -- icon name: smartphone | refurbished | tablet | watch | headphones | charger | shield (no emoji)
  parent_id  bigint references shop.categories(id) on delete set null,
  sort       int not null default 0,
  active     boolean not null default true
);

create table shop.brands (
  id        bigint generated always as identity primary key,
  slug      text not null unique,
  name      text not null,
  logo_url  text,
  sort      int not null default 0,
  active    boolean not null default true
);

create table shop.products (
  id           bigint generated always as identity primary key,
  slug         text not null unique,
  name         text not null,
  brand_id     bigint references shop.brands(id) on delete set null,
  category_id  bigint references shop.categories(id) on delete set null,
  condition    text not null default 'new' check (condition in ('new','used','open_box')),
  description  text,
  specs        jsonb not null default '{}',   -- {"Display":"6.7\" OLED","Camera":"48MP",...}
  warranty     text,                          -- e.g. "1 year official"
  badge        text,                          -- e.g. "hot", "new"
  featured     boolean not null default false,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on shop.products (category_id) where active;
create index on shop.products (brand_id) where active;
create trigger touch before update on shop.products for each row execute function shop.touch_updated_at();

create table shop.product_variants (
  id          bigint generated always as identity primary key,
  product_id  bigint not null references shop.products(id) on delete cascade,
  sku         text unique,
  storage     text,
  ram         text,
  color       text,
  price       int check (price > 0),                       -- null = not priced yet → hidden from store
  old_price   int check (old_price is null or old_price > 0),
  stock       int check (stock is null or stock >= 0),   -- null = not tracked
  sort        int not null default 0,
  active      boolean not null default true
);
create index on shop.product_variants (product_id);

create table shop.product_images (
  id          bigint generated always as identity primary key,
  product_id  bigint not null references shop.products(id) on delete cascade,
  url         text not null,
  alt         text,
  sort        int not null default 0                     -- 0 = main photo
);
create index on shop.product_images (product_id, sort);

create table shop.banners (
  id                bigint generated always as identity primary key,
  title             text not null,
  subtitle          text,
  tag               text,
  image_url         text,
  mobile_image_url  text,
  link              text,
  sort              int not null default 0,
  active            boolean not null default true,
  starts_at         timestamptz,
  ends_at           timestamptz
);

create table shop.delivery_rates (
  id        bigint generated always as identity primary key,
  city      text not null unique,     -- '*' = everywhere else
  charge    int not null check (charge >= 0),
  eta_days  text                      -- e.g. "2-4 days"
);
insert into shop.delivery_rates (city, charge, eta_days) values
  ('Abbottabad', 0, 'Same day'),
  ('*', 300, '2-5 days');             -- placeholder: set real rates in admin

-- ---------- Customers & orders ----------
create table shop.customers (
  id          bigint generated always as identity primary key,
  name        text not null,
  phone       text not null unique,   -- normalised 03XXXXXXXXX
  email       text,
  city        text,
  created_at  timestamptz not null default now()
);

create table shop.orders (
  id               bigint generated always as identity primary key,
  order_number     text not null unique,
  customer_id      bigint references shop.customers(id) on delete set null,
  customer_name    text not null,
  phone            text not null,
  city             text not null,
  address          text not null,
  notes            text,
  subtotal         int not null,
  delivery_charge  int not null default 0,
  discount         int not null default 0,
  total            int not null,
  payment_method   text not null default 'cod' check (payment_method in ('cod','bank','jazzcash','easypaisa','card')),
  status           text not null default 'pending'
                   check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on shop.orders (status, created_at desc);
create index on shop.orders (phone);
create trigger touch before update on shop.orders for each row execute function shop.touch_updated_at();

create table shop.order_items (
  id             bigint generated always as identity primary key,
  order_id       bigint not null references shop.orders(id) on delete cascade,
  product_id     bigint references shop.products(id) on delete set null,
  variant_id     bigint references shop.product_variants(id) on delete set null,
  name           text not null,       -- snapshot at order time
  variant_label  text,
  price          int not null,
  qty            int not null check (qty > 0)
);
create index on shop.order_items (order_id);

create table shop.order_status_history (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references shop.orders(id) on delete cascade,
  status      text not null,
  created_at  timestamptz not null default now()
);

create or replace function shop.log_order_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into shop.order_status_history (order_id, status) values (new.id, new.status);
  end if;
  return new;
end $$;
create trigger log_status after insert or update of status on shop.orders
  for each row execute function shop.log_order_status();

-- ---------- Security ----------
-- Catalogue: anyone can read active rows; admins do everything.
-- Orders/customers: no direct public access. Migration 0002 adds shop.place_order() and
-- shop.track_order() (security definer) so prices/stock are computed on the server.
do $$ declare t text; begin
  foreach t in array array['categories','brands','products','product_variants','product_images','banners','delivery_rates',
                           'customers','orders','order_items','order_status_history'] loop
    execute format('alter table shop.%I enable row level security', t);
    execute format('create policy "admin all" on shop.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy "public read" on shop.categories       for select using (active);
create policy "public read" on shop.brands           for select using (active);
create policy "public read" on shop.products         for select using (active);
create policy "public read" on shop.product_variants for select using (active and price is not null and exists (
  select 1 from shop.products p where p.id = product_id and p.active));
create policy "public read" on shop.product_images   for select using (exists (
  select 1 from shop.products p where p.id = product_id and p.active));
create policy "public read" on shop.banners          for select using (
  active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy "public read" on shop.delivery_rates   for select using (true);

grant usage on schema shop to anon, authenticated, service_role;
grant select on shop.categories, shop.brands, shop.products, shop.product_variants,
                shop.product_images, shop.banners, shop.delivery_rates to anon;
grant select, insert, update, delete on all tables in schema shop to authenticated;
grant all on all tables in schema shop to service_role;
grant usage on all sequences in schema shop to authenticated, service_role;
