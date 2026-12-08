-- Anmol Mobile: full setup for a NEW, empty Supabase project.
-- Paste the whole file into SQL Editor → Run, once. Built from supabase/migrations/* + seed.sql.
begin;

-- ===== supabase/migrations/20261208000001_shop_schema.sql =====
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

-- ===== supabase/migrations/20261208000002_orders_functions.sql =====
-- ================================================================
--   ANMOL MOBILE — CHECKOUT, TRACKING, MY ORDERS
--   Orders are only created through shop.place_order(): prices, stock and
--   delivery charge come from the database, never from the browser.
-- ================================================================

alter table shop.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists orders_user_id_idx on shop.orders (user_id);

create sequence if not exists shop.order_number_seq start 10001;

-- 03XXXXXXXXX from "0300-1234567", "+92 300 1234567", "923001234567" …; null if not a PK mobile
create or replace function shop.normalize_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select case
    when d ~ '^03[0-9]{9}$'  then d
    when d ~ '^923[0-9]{9}$' then '0' || substr(d, 3)
    when d ~ '^3[0-9]{9}$'   then '0' || d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x;
$$;

-- p_items: [{"variant_id": 12, "qty": 1}, ...]
create or replace function shop.place_order(
  p_name text, p_phone text, p_city text, p_address text, p_notes text, p_items jsonb
) returns table (order_number text, total int)
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := shop.normalize_phone(p_phone);
  v_city  text := initcap(trim(coalesce(p_city, '')));
  v_line  record;
  v_subtotal int := 0;
  v_delivery int;
  v_customer bigint;
  v_order bigint;
  v_number text;
begin
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Please enter your name'; end if;
  if v_phone is null then raise exception 'Please enter a valid mobile number (03XXXXXXXXX)'; end if;
  if v_city = '' then raise exception 'Please enter your city'; end if;
  if length(trim(coalesce(p_address, ''))) < 8 then raise exception 'Please enter your full address'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'Your cart is empty';
  end if;

  -- ponytail: per-phone throttle against spam orders; add captcha if abuse appears
  if (select count(*) from shop.orders o where o.phone = v_phone and o.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many orders from this number. Please call or WhatsApp us.';
  end if;

  -- validate + lock every line first (consistent order → no deadlocks)
  for v_line in
    select i.variant_id, i.qty, v.price, v.stock, v.storage, v.ram, v.color, p.id as product_id, p.name
    from jsonb_to_recordset(p_items) as i(variant_id bigint, qty int)
    join shop.product_variants v on v.id = i.variant_id and v.active and v.price is not null
    join shop.products p on p.id = v.product_id and p.active
    order by i.variant_id
    for update of v
  loop
    if v_line.qty is null or v_line.qty not between 1 and 5 then raise exception 'Quantity must be 1 to 5'; end if;
    if v_line.stock is not null and v_line.stock < v_line.qty then
      raise exception '% is out of stock', v_line.name;
    end if;
    v_subtotal := v_subtotal + v_line.price * v_line.qty;
  end loop;

  if (select count(distinct x.variant_id) from jsonb_to_recordset(p_items) as x(variant_id bigint)) <> jsonb_array_length(p_items)
     or v_subtotal = 0
     or (select count(*) from jsonb_to_recordset(p_items) as i(variant_id bigint)
         join shop.product_variants v on v.id = i.variant_id and v.active and v.price is not null
         join shop.products p on p.id = v.product_id and p.active) <> jsonb_array_length(p_items) then
    raise exception 'Some items in your cart are no longer available. Please refresh your cart.';
  end if;

  select r.charge into v_delivery from shop.delivery_rates r
  where lower(r.city) = lower(v_city) or r.city = '*'
  order by (r.city = '*') limit 1;
  v_delivery := coalesce(v_delivery, 0);

  insert into shop.customers (name, phone, city) values (trim(p_name), v_phone, v_city)
  on conflict (phone) do update set name = excluded.name, city = excluded.city
  returning id into v_customer;

  v_number := 'AM' || nextval('shop.order_number_seq');
  insert into shop.orders (order_number, customer_id, user_id, customer_name, phone, city, address, notes,
                           subtotal, delivery_charge, total)
  values (v_number, v_customer, auth.uid(), trim(p_name), v_phone, v_city, trim(p_address), nullif(trim(p_notes), ''),
          v_subtotal, v_delivery, v_subtotal + v_delivery)
  returning id into v_order;

  insert into shop.order_items (order_id, product_id, variant_id, name, variant_label, price, qty)
  select v_order, p.id, v.id, p.name,
         nullif(concat_ws(' · ', v.storage, v.ram, v.color), ''), v.price, i.qty
  from jsonb_to_recordset(p_items) as i(variant_id bigint, qty int)
  join shop.product_variants v on v.id = i.variant_id
  join shop.products p on p.id = v.product_id;

  update shop.product_variants v set stock = v.stock - i.qty
  from jsonb_to_recordset(p_items) as i(variant_id bigint, qty int)
  where v.id = i.variant_id and v.stock is not null;

  return query select v_number, v_subtotal + v_delivery;
end $$;

-- Order status for a guest: needs the order number AND the phone used at checkout
create or replace function shop.track_order(p_order_number text, p_phone text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'status', o.status, 'created_at', o.created_at,
    'customer_name', o.customer_name, 'city', o.city,
    'subtotal', o.subtotal, 'delivery_charge', o.delivery_charge, 'total', o.total,
    'payment_method', o.payment_method,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'variant', i.variant_label, 'price', i.price, 'qty', i.qty) order by i.id), '[]')
              from shop.order_items i where i.order_id = o.id),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('status', h.status, 'at', h.created_at) order by h.id), '[]')
                from shop.order_status_history h where h.order_id = o.id)
  )
  from shop.orders o
  where upper(o.order_number) = upper(trim(p_order_number))
    and o.phone = shop.normalize_phone(p_phone);
$$;

revoke execute on function shop.place_order(text, text, text, text, text, jsonb) from public;
revoke execute on function shop.track_order(text, text) from public;
grant execute on function shop.place_order(text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function shop.track_order(text, text) to anon, authenticated;
grant execute on function shop.normalize_phone(text) to anon, authenticated;

-- Signed-in customers see their own orders
create policy "own orders" on shop.orders for select using (user_id = (select auth.uid()));
create policy "own order items" on shop.order_items for select using (
  exists (select 1 from shop.orders o where o.id = order_id and o.user_id = (select auth.uid())));

-- ===== supabase/migrations/20261209000001_counter_sales.sql =====
-- ================================================================
--   ANMOL MOBILE — SHOP COUNTER: IMEI STOCK, SALES, RETURNS, KHATA
--   Stock-in (purchases from suppliers, each phone by IMEI), counter sales
--   with invoices, returns, and one ledger that gives the customer khata,
--   supplier khata and daily cash book. Admin-only (RLS "admin all").
-- ================================================================

-- latest cost price per variant (set by stock-in); used for profit on items without IMEI
alter table shop.product_variants add column if not exists cost int check (cost is null or cost >= 0);
alter table shop.order_items add column if not exists cost int;

-- online orders: snapshot the cost when the order is placed, so profit reports stay right
create or replace function shop.order_item_cost() returns trigger
language plpgsql set search_path = '' as $$
begin
  select v.cost into new.cost from shop.product_variants v where v.id = new.variant_id;
  return new;
end $$;
create trigger set_cost before insert on shop.order_items for each row execute function shop.order_item_cost();

create table shop.suppliers (
  id          bigint generated always as identity primary key,
  name        text not null,
  phone       text,
  note        text,
  created_at  timestamptz not null default now()
);

create table shop.purchases (
  id           bigint generated always as identity primary key,
  supplier_id  bigint references shop.suppliers(id) on delete restrict,
  total        int not null default 0,
  paid         int not null default 0,
  method       text not null default 'cash',
  note         text,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now()
);

create table shop.purchase_items (
  id           bigint generated always as identity primary key,
  purchase_id  bigint not null references shop.purchases(id) on delete cascade,
  variant_id   bigint references shop.product_variants(id) on delete set null,
  qty          int not null check (qty > 0),
  cost         int not null check (cost >= 0)
);
create index on shop.purchase_items (purchase_id);

-- one row per phone in the shop
create table shop.stock_units (
  id            bigint generated always as identity primary key,
  variant_id    bigint not null references shop.product_variants(id) on delete restrict,
  imei          text not null unique,
  cost          int,
  status        text not null default 'in_stock' check (status in ('in_stock', 'sold')),
  purchase_id   bigint references shop.purchases(id) on delete set null,
  sale_item_id  bigint,
  order_id      bigint references shop.orders(id) on delete set null,
  sold_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index on shop.stock_units (variant_id) where status = 'in_stock';

create sequence if not exists shop.invoice_seq start 1001;

create table shop.sales (
  id             bigint generated always as identity primary key,
  invoice_no     text not null unique,
  customer_id    bigint references shop.customers(id) on delete restrict,
  customer_name  text not null,
  phone          text,
  subtotal       int not null default 0,
  discount       int not null default 0 check (discount >= 0),
  total          int not null default 0,
  paid           int not null default 0,
  method         text not null default 'cash' check (method in ('cash', 'bank', 'jazzcash', 'easypaisa', 'card')),
  note           text,
  created_by     uuid default auth.uid(),
  created_at     timestamptz not null default now()
);
create index on shop.sales (created_at desc);

create table shop.sale_items (
  id             bigint generated always as identity primary key,
  sale_id        bigint not null references shop.sales(id) on delete cascade,
  variant_id     bigint references shop.product_variants(id) on delete set null,
  unit_id        bigint references shop.stock_units(id) on delete set null,
  name           text not null,
  variant_label  text,
  imei           text,
  price          int not null check (price >= 0),
  cost           int not null default 0,
  qty            int not null check (qty > 0),
  returned       int not null default 0,
  check (returned between 0 and qty)
);
create index on shop.sale_items (sale_id);
create index on shop.sale_items (imei) where imei is not null;
alter table shop.stock_units add foreign key (sale_item_id) references shop.sale_items(id) on delete set null;

create table shop.sale_returns (
  id            bigint generated always as identity primary key,
  sale_item_id  bigint not null references shop.sale_items(id) on delete cascade,
  qty           int not null check (qty > 0),
  refund        int not null check (refund >= 0),
  method        text not null,   -- cash | bank | jazzcash | easypaisa | card | credit (taken off the customer's khata)
  note          text,
  created_by    uuid default auth.uid(),
  created_at    timestamptz not null default now()
);

-- Every money movement. due: + party owes more (customer owes us / we owe supplier), - less.
-- cash: + money in, - money out (method says where: cash drawer, bank, JazzCash...).
create table shop.ledger (
  id           bigint generated always as identity primary key,
  customer_id  bigint references shop.customers(id) on delete restrict,
  supplier_id  bigint references shop.suppliers(id) on delete restrict,
  kind         text not null check (kind in ('sale', 'return', 'purchase', 'payment', 'expense', 'cash_in', 'opening')),
  due          int not null default 0,
  cash         int not null default 0,
  method       text not null default 'cash',
  sale_id      bigint references shop.sales(id) on delete set null,
  purchase_id  bigint references shop.purchases(id) on delete set null,
  note         text,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  check (customer_id is null or supplier_id is null)
);
create index on shop.ledger (created_at);
create index on shop.ledger (customer_id) where customer_id is not null;
create index on shop.ledger (supplier_id) where supplier_id is not null;

create view shop.customer_balances with (security_invoker = true) as
  select c.id, c.name, c.phone, coalesce(sum(l.due), 0)::bigint as balance, max(l.created_at) as last_at
  from shop.customers c join shop.ledger l on l.customer_id = c.id
  group by c.id;

create view shop.supplier_balances with (security_invoker = true) as
  select s.id, s.name, s.phone, coalesce(sum(l.due), 0)::bigint as balance, max(l.created_at) as last_at
  from shop.suppliers s left join shop.ledger l on l.supplier_id = s.id
  group by s.id;

-- ---------- stock-in ----------
-- p_items: [{"variant_id": 1, "cost": 95000, "imeis": ["35...", "35..."]}, {"variant_id": 9, "cost": 800, "qty": 10}]
create or replace function shop.stock_in(p_supplier bigint, p_items jsonb, p_paid int, p_method text, p_note text)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_pid bigint; v_total int := 0; v_qty int; v_dup text; l record;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Add at least one item'; end if;

  insert into shop.purchases (supplier_id, paid, method, note)
  values (p_supplier, coalesce(p_paid, 0), coalesce(p_method, 'cash'), nullif(trim(p_note), ''))
  returning id into v_pid;

  for l in
    select (e->>'variant_id')::bigint as variant_id, (e->>'cost')::int as cost, (e->>'qty')::int as qty,
           array(select distinct upper(trim(x)) from jsonb_array_elements_text(coalesce(e->'imeis', '[]')) x where trim(x) <> '') as imeis,
           (select count(*) from jsonb_array_elements_text(coalesce(e->'imeis', '[]')) x where trim(x) <> '') as raw_count
    from jsonb_array_elements(p_items) e
  loop
    if not exists (select 1 from shop.product_variants v where v.id = l.variant_id) then raise exception 'Pick a product for every line'; end if;
    if l.cost is null or l.cost < 0 then raise exception 'Enter the cost price for every line'; end if;
    if cardinality(l.imeis) <> l.raw_count then raise exception 'The same IMEI was scanned twice'; end if;
    v_qty := case when cardinality(l.imeis) > 0 then cardinality(l.imeis) else coalesce(l.qty, 0) end;
    if v_qty < 1 then raise exception 'Scan the IMEIs or enter a quantity for every line'; end if;

    select u.imei into v_dup from shop.stock_units u where u.imei = any(l.imeis) limit 1;
    if v_dup is not null then raise exception 'IMEI % is already in the system', v_dup; end if;

    insert into shop.purchase_items (purchase_id, variant_id, qty, cost) values (v_pid, l.variant_id, v_qty, l.cost);
    insert into shop.stock_units (variant_id, imei, cost, purchase_id)
      select l.variant_id, x, l.cost, v_pid from unnest(l.imeis) x;
    update shop.product_variants v set stock = coalesce(v.stock, 0) + v_qty, cost = l.cost where v.id = l.variant_id;
    v_total := v_total + v_qty * l.cost;
  end loop;

  if coalesce(p_paid, 0) < 0 or coalesce(p_paid, 0) > v_total then raise exception 'Paid amount must be between 0 and the bill total'; end if;
  if p_supplier is null and coalesce(p_paid, 0) <> v_total then raise exception 'Pick a supplier to buy on credit'; end if;

  update shop.purchases set total = v_total where id = v_pid;
  insert into shop.ledger (supplier_id, kind, due, cash, method, purchase_id, note)
  values (p_supplier, 'purchase', v_total - coalesce(p_paid, 0), -coalesce(p_paid, 0), coalesce(p_method, 'cash'), v_pid, nullif(trim(p_note), ''));
  return v_pid;
end $$;

-- ---------- counter sale ----------
-- p_items: [{"variant_id": 1, "unit_id": 7, "price": 101000, "qty": 1}, {"variant_id": 9, "price": 1200, "qty": 2}]
create or replace function shop.pos_sale(p_name text, p_phone text, p_items jsonb, p_discount int, p_paid int, p_method text, p_note text)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '\s', '', 'g'), '');
  v_name text := coalesce(nullif(trim(p_name), ''), 'Walk-in customer');
  v_customer bigint; v_sale bigint; v_item bigint; v_sub int := 0; v_total int; v_due int;
  l record; u_id bigint; u_imei text; u_cost int; u_status text;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Scan or add at least one item'; end if;
  if v_phone is not null then
    v_phone := shop.normalize_phone(v_phone);
    if v_phone is null then raise exception 'Enter a valid mobile number (03XXXXXXXXX) or leave it empty'; end if;
    insert into shop.customers (name, phone) values (v_name, v_phone)
    on conflict (phone) do update set name = case when excluded.name = 'Walk-in customer' then shop.customers.name else excluded.name end
    returning id, name into v_customer, v_name;
  end if;

  insert into shop.sales (invoice_no, customer_id, customer_name, phone, method, note)
  values ('INV-' || nextval('shop.invoice_seq'), v_customer, v_name, v_phone, coalesce(p_method, 'cash'), nullif(trim(p_note), ''))
  returning id into v_sale;

  for l in
    select (e->>'variant_id')::bigint as variant_id, (e->>'unit_id')::bigint as unit_id,
           (e->>'price')::int as price, coalesce((e->>'qty')::int, 1) as qty,
           v.stock, v.cost, p.name, nullif(concat_ws(' · ', v.storage, v.ram, v.color), '') as label
    from jsonb_array_elements(p_items) e
    join shop.product_variants v on v.id = (e->>'variant_id')::bigint
    join shop.products p on p.id = v.product_id
    order by 1
    for update of v
  loop
    if l.price is null or l.price < 0 then raise exception 'Enter a price for %', l.name; end if;
    if l.qty < 1 then raise exception 'Quantity must be at least 1'; end if;
    u_id := null; u_imei := null; u_cost := null; u_status := null;
    if l.unit_id is not null then
      select s.id, s.imei, s.cost, s.status into u_id, u_imei, u_cost, u_status
      from shop.stock_units s where s.id = l.unit_id and s.variant_id = l.variant_id for update;
      if u_id is null or u_status <> 'in_stock' then raise exception 'That IMEI for % is not in stock', l.name; end if;
      if l.qty <> 1 then raise exception 'One IMEI = one phone'; end if;
    elsif exists (select 1 from shop.stock_units s where s.variant_id = l.variant_id and s.status = 'in_stock') then
      raise exception '% is tracked by IMEI: scan the phone''s IMEI', l.name;
    end if;
    if l.stock is not null and l.stock < l.qty then raise exception '% is out of stock', l.name; end if;

    insert into shop.sale_items (sale_id, variant_id, unit_id, name, variant_label, imei, price, cost, qty)
    values (v_sale, l.variant_id, u_id, l.name, l.label, u_imei, l.price, coalesce(u_cost, l.cost, 0), l.qty)
    returning id into v_item;
    if u_id is not null then
      update shop.stock_units set status = 'sold', sale_item_id = v_item, sold_at = now() where id = u_id;
    end if;
    update shop.product_variants v set stock = v.stock - l.qty where v.id = l.variant_id and v.stock is not null;
    v_sub := v_sub + l.price * l.qty;
  end loop;

  if (select count(*) from jsonb_array_elements(p_items)) <> (select count(*) from shop.sale_items where sale_id = v_sale) then
    raise exception 'An item was not found. Refresh and try again.';
  end if;
  if coalesce(p_discount, 0) < 0 or coalesce(p_discount, 0) > v_sub then raise exception 'Discount can''t be more than the bill'; end if;
  v_total := v_sub - coalesce(p_discount, 0);
  if coalesce(p_paid, v_total) < 0 or coalesce(p_paid, v_total) > v_total then raise exception 'Paid amount must be between 0 and the bill total'; end if;
  v_due := v_total - coalesce(p_paid, v_total);
  if v_due > 0 and v_customer is null then raise exception 'Enter the customer''s phone to sell on udhaar (credit)'; end if;

  update shop.sales set subtotal = v_sub, discount = coalesce(p_discount, 0), total = v_total, paid = v_total - v_due where id = v_sale;
  insert into shop.ledger (customer_id, kind, due, cash, method, sale_id)
  values (v_customer, 'sale', v_due, v_total - v_due, coalesce(p_method, 'cash'), v_sale);
  return v_sale;
end $$;

-- ---------- return ----------
-- The refund first clears any udhaar the customer still owes; only the rest is paid out.
-- p_method 'credit' keeps the whole refund on the khata (customer's advance) instead of paying out.
create or replace function shop.pos_return(p_item bigint, p_qty int, p_refund int, p_method text, p_note text)
returns void language plpgsql set search_path = '' as $$
declare i record; v_owed int := 0; v_off int;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select si.*, s.customer_id into i from shop.sale_items si join shop.sales s on s.id = si.sale_id where si.id = p_item for update of si;
  if i.id is null then raise exception 'Item not found'; end if;
  if coalesce(p_qty, 0) < 1 or p_qty > i.qty - i.returned then raise exception 'Only % left to return', i.qty - i.returned; end if;
  if coalesce(p_refund, -1) < 0 or p_refund > i.price * p_qty then raise exception 'Refund can be 0 to %', i.price * p_qty; end if;
  if p_method = 'credit' and i.customer_id is null then raise exception 'This sale has no customer khata; refund in cash'; end if;

  update shop.sale_items set returned = returned + p_qty where id = i.id;
  insert into shop.sale_returns (sale_item_id, qty, refund, method, note) values (i.id, p_qty, p_refund, p_method, nullif(trim(p_note), ''));
  if i.unit_id is not null then
    update shop.stock_units set status = 'in_stock', sale_item_id = null, sold_at = null where id = i.unit_id;
  end if;
  update shop.product_variants v set stock = v.stock + p_qty where v.id = i.variant_id and v.stock is not null;
  if i.customer_id is not null then
    select greatest(coalesce(sum(due), 0), 0) into v_owed from shop.ledger where customer_id = i.customer_id;
  end if;
  v_off := case when p_method = 'credit' then p_refund else least(v_owed, p_refund) end;
  insert into shop.ledger (customer_id, kind, due, cash, method, sale_id, note)
  values (i.customer_id, 'return', -v_off, -(p_refund - v_off),
          case when p_method = 'credit' then 'cash' else p_method end, i.sale_id, nullif(trim(p_note), ''));
end $$;

-- cash in the drawer before a moment (opening balance for the cash book)
create or replace function shop.cash_before(p_at timestamptz) returns bigint
language sql stable set search_path = '' as $$
  select coalesce(sum(cash), 0)::bigint from shop.ledger where method = 'cash' and created_at < p_at;
$$;

-- one row per Pakistan day: counter sales, online orders, returns, expenses, profit
create or replace function shop.daily_report(p_from date, p_to date)
returns table (day date, invoices int, counter bigint, counter_cost bigint, refunds bigint, returned_cost bigint,
               online bigint, online_cost bigint, expenses bigint, profit bigint)
language sql stable set search_path = '' as $$
  with d as (select generate_series(p_from, p_to, interval '1 day')::date as day),
  s as (select (created_at at time zone 'Asia/Karachi')::date as day, count(*) as n, sum(total) as amt from shop.sales group by 1),
  sc as (select (s.created_at at time zone 'Asia/Karachi')::date as day, sum(i.cost * i.qty) as amt
         from shop.sale_items i join shop.sales s on s.id = i.sale_id group by 1),
  r as (select (r.created_at at time zone 'Asia/Karachi')::date as day, sum(r.refund) as amt, sum(i.cost * r.qty) as cost
        from shop.sale_returns r join shop.sale_items i on i.id = r.sale_item_id group by 1),
  o as (select (created_at at time zone 'Asia/Karachi')::date as day, sum(total - delivery_charge) as amt
        from shop.orders where status <> 'cancelled' group by 1),
  oc as (select (o.created_at at time zone 'Asia/Karachi')::date as day, sum(coalesce(i.cost, 0) * i.qty) as amt
         from shop.order_items i join shop.orders o on o.id = i.order_id where o.status <> 'cancelled' group by 1),
  e as (select (created_at at time zone 'Asia/Karachi')::date as day, -sum(cash) as amt from shop.ledger where kind = 'expense' group by 1)
  select d.day, coalesce(s.n, 0)::int, coalesce(s.amt, 0), coalesce(sc.amt, 0), coalesce(r.amt, 0), coalesce(r.cost, 0),
         coalesce(o.amt, 0), coalesce(oc.amt, 0), coalesce(e.amt, 0),
         (coalesce(s.amt, 0) - coalesce(r.amt, 0) - coalesce(sc.amt, 0) + coalesce(r.cost, 0)
          + coalesce(o.amt, 0) - coalesce(oc.amt, 0) - coalesce(e.amt, 0))::bigint
  from d left join s using (day) left join sc using (day) left join r using (day)
         left join o using (day) left join oc using (day) left join e using (day)
  order by d.day desc;
$$;

-- ---------- security ----------
do $$ declare t text; begin
  foreach t in array array['suppliers','purchases','purchase_items','stock_units','sales','sale_items','sale_returns','ledger'] loop
    execute format('alter table shop.%I enable row level security', t);
    execute format('create policy "admin all" on shop.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

grant select, insert, update, delete on shop.suppliers, shop.purchases, shop.purchase_items, shop.stock_units,
  shop.sales, shop.sale_items, shop.sale_returns, shop.ledger to authenticated;
grant select on shop.customer_balances, shop.supplier_balances to authenticated;
grant all on all tables in schema shop to service_role;
grant usage on all sequences in schema shop to authenticated, service_role;

revoke execute on function shop.stock_in(bigint, jsonb, int, text, text) from public, anon;
revoke execute on function shop.pos_sale(text, text, jsonb, int, int, text, text) from public, anon;
revoke execute on function shop.pos_return(bigint, int, int, text, text) from public, anon;
revoke execute on function shop.cash_before(timestamptz) from public, anon;
revoke execute on function shop.daily_report(date, date) from public, anon;
grant execute on function shop.stock_in(bigint, jsonb, int, text, text) to authenticated;
grant execute on function shop.pos_sale(text, text, jsonb, int, int, text, text) to authenticated;
grant execute on function shop.pos_return(bigint, int, int, text, text) to authenticated;
grant execute on function shop.cash_before(timestamptz) to authenticated;
grant execute on function shop.daily_report(date, date) to authenticated;

-- ===== supabase/seed.sql =====
-- ================================================================
--   ANMOL MOBILE — CATALOGUE SEED (categories, brands, current phones)
--   Run after the migrations. Safe to re-run (skips existing slugs).
--
--   Every variant is inserted WITHOUT a price, so nothing shows in the store
--   until the shop sets a price (and checks the specs) for it.
--   Specs list only well-known facts; verify against the box before selling.
-- ================================================================

insert into shop.categories (slug, name, icon, sort) values
  ('mobiles',      'Mobiles',             'smartphone', 1),
  ('tablets',      'Tablets',             'tablet',     2),
  ('smartwatches', 'Smartwatches',        'watch',      3),
  ('audio',        'Earbuds & Audio',     'headphones', 4),
  ('chargers',     'Chargers & Cables',   'charger',    5),
  ('covers',       'Covers & Protectors', 'shield',     6)
on conflict (slug) do nothing;

insert into shop.brands (slug, name, sort) values
  ('apple', 'Apple', 1), ('samsung', 'Samsung', 2), ('xiaomi', 'Xiaomi', 3), ('infinix', 'Infinix', 4),
  ('tecno', 'Tecno', 5), ('vivo', 'Vivo', 6), ('oppo', 'Oppo', 7), ('realme', 'Realme', 8),
  ('google', 'Google', 9), ('oneplus', 'OnePlus', 10)
on conflict (slug) do nothing;

-- b = brand slug, n = name, c = condition, s = specs, v = [[storage, ram], ...]
do $$
declare
  p jsonb; v jsonb; pid bigint; i int := 0; nm text;
  phones jsonb := $json$[
  {"b":"apple","n":"iPhone 17 Pro Max","s":{"Display":"6.9\" Super Retina XDR, 120Hz","Chip":"A19 Pro","Camera":"48MP triple"},"v":[["256GB",null],["512GB",null],["1TB",null],["2TB",null]]},
  {"b":"apple","n":"iPhone 17 Pro","s":{"Display":"6.3\" Super Retina XDR, 120Hz","Chip":"A19 Pro","Camera":"48MP triple"},"v":[["256GB",null],["512GB",null],["1TB",null]]},
  {"b":"apple","n":"iPhone Air","s":{"Display":"6.5\" Super Retina XDR, 120Hz","Chip":"A19 Pro","Camera":"48MP"},"v":[["256GB",null],["512GB",null],["1TB",null]]},
  {"b":"apple","n":"iPhone 17","s":{"Display":"6.3\" Super Retina XDR, 120Hz","Chip":"A19","Camera":"48MP dual"},"v":[["256GB",null],["512GB",null]]},
  {"b":"apple","n":"iPhone 16","s":{"Display":"6.1\" Super Retina XDR","Chip":"A18","Camera":"48MP dual"},"v":[["128GB",null],["256GB",null],["512GB",null]]},
  {"b":"apple","n":"iPhone 16e","s":{"Display":"6.1\" Super Retina XDR","Chip":"A18","Camera":"48MP"},"v":[["128GB",null],["256GB",null],["512GB",null]]},
  {"b":"apple","n":"iPhone 15","s":{"Display":"6.1\" Super Retina XDR","Chip":"A16 Bionic","Camera":"48MP dual"},"v":[["128GB",null],["256GB",null],["512GB",null]]},

  {"b":"samsung","n":"Galaxy S25 Ultra","s":{"Display":"6.9\" QHD+ AMOLED, 120Hz","Chip":"Snapdragon 8 Elite for Galaxy","Camera":"200MP quad","Battery":"5000mAh"},"v":[["256GB","12GB"],["512GB","12GB"],["1TB","12GB"]]},
  {"b":"samsung","n":"Galaxy S25","s":{"Display":"6.2\" FHD+ AMOLED, 120Hz","Chip":"Snapdragon 8 Elite for Galaxy","Camera":"50MP triple","Battery":"4000mAh"},"v":[["128GB","12GB"],["256GB","12GB"]]},
  {"b":"samsung","n":"Galaxy S25 FE","s":{"Display":"6.7\" AMOLED, 120Hz","Chip":"Exynos 2400","Camera":"50MP triple","Battery":"4900mAh"},"v":[["128GB","8GB"],["256GB","8GB"],["512GB","8GB"]]},
  {"b":"samsung","n":"Galaxy Z Fold7","s":{"Display":"8.0\" inner, 6.5\" cover","Chip":"Snapdragon 8 Elite for Galaxy","Camera":"200MP triple","Battery":"4400mAh"},"v":[["256GB","12GB"],["512GB","12GB"]]},
  {"b":"samsung","n":"Galaxy Z Flip7","s":{"Display":"6.9\" inner, 4.1\" cover","Chip":"Exynos 2500","Camera":"50MP dual","Battery":"4300mAh"},"v":[["256GB","12GB"],["512GB","12GB"]]},
  {"b":"samsung","n":"Galaxy A56 5G","s":{"Display":"6.7\" AMOLED, 120Hz","Chip":"Exynos 1580","Camera":"50MP triple","Battery":"5000mAh"},"v":[["128GB","8GB"],["256GB","8GB"],["256GB","12GB"]]},
  {"b":"samsung","n":"Galaxy A36 5G","s":{"Display":"6.7\" AMOLED, 120Hz","Chip":"Snapdragon 6 Gen 3","Camera":"50MP triple","Battery":"5000mAh"},"v":[["128GB","8GB"],["256GB","8GB"]]},
  {"b":"samsung","n":"Galaxy A16","s":{"Display":"6.7\"","Camera":"50MP triple","Battery":"5000mAh"},"v":[["128GB","6GB"],["256GB","8GB"]]},

  {"b":"xiaomi","n":"Xiaomi 15","s":{"Display":"6.36\" AMOLED, 120Hz","Chip":"Snapdragon 8 Elite","Camera":"50MP Leica triple"},"v":[["256GB","12GB"],["512GB","12GB"]]},
  {"b":"xiaomi","n":"Redmi Note 14 Pro 5G","s":{"Display":"6.67\" AMOLED, 120Hz","Chip":"Dimensity 7300-Ultra","Camera":"200MP","Battery":"5110mAh"},"v":[["256GB","8GB"],["512GB","12GB"]]},
  {"b":"xiaomi","n":"Redmi Note 14","s":{"Display":"6.67\" AMOLED","Chip":"Helio G99-Ultra","Camera":"108MP","Battery":"5500mAh"},"v":[["128GB","6GB"],["256GB","8GB"]]},
  {"b":"xiaomi","n":"Redmi 14C","s":{"Display":"6.88\"","Chip":"Helio G81-Ultra","Camera":"50MP","Battery":"5160mAh"},"v":[["128GB","4GB"],["256GB","8GB"]]},
  {"b":"xiaomi","n":"Poco X7 Pro","s":{"Display":"6.67\" AMOLED, 120Hz","Chip":"Dimensity 8400-Ultra","Camera":"50MP","Battery":"6000mAh"},"v":[["256GB","8GB"],["512GB","12GB"]]},

  {"b":"infinix","n":"Infinix Note 50 Pro","s":{"Display":"6.78\" AMOLED","Chip":"Helio G100 Ultimate","Camera":"50MP","Battery":"5200mAh"},"v":[["256GB","8GB"]]},
  {"b":"infinix","n":"Infinix Hot 50","s":{"Display":"6.78\"","Camera":"50MP","Battery":"5000mAh"},"v":[["128GB","8GB"],["256GB","8GB"]]},
  {"b":"infinix","n":"Infinix Smart 9","s":{"Display":"6.7\"","Chip":"Helio G81","Battery":"5000mAh"},"v":[["64GB","3GB"],["128GB","4GB"]]},

  {"b":"tecno","n":"Tecno Spark 30 Pro","s":{"Display":"6.78\" AMOLED, 120Hz","Chip":"Helio G100","Camera":"108MP","Battery":"5000mAh"},"v":[["128GB","8GB"],["256GB","8GB"]]},
  {"b":"tecno","n":"Tecno Camon 30","s":{"Display":"6.78\" AMOLED","Camera":"50MP","Battery":"5000mAh"},"v":[["256GB","8GB"]]},
  {"b":"tecno","n":"Tecno Pova 6 Pro 5G","s":{"Display":"6.78\" AMOLED","Chip":"Dimensity 6080","Camera":"108MP","Battery":"6000mAh"},"v":[["256GB","8GB"],["256GB","12GB"]]},

  {"b":"vivo","n":"Vivo V50","s":{"Display":"6.77\" AMOLED","Chip":"Snapdragon 7 Gen 3","Camera":"50MP","Battery":"6000mAh"},"v":[["256GB","8GB"],["512GB","12GB"]]},
  {"b":"vivo","n":"Vivo Y19s","s":{"Display":"6.68\"","Chip":"Unisoc T612","Camera":"50MP","Battery":"5500mAh"},"v":[["128GB","4GB"],["128GB","6GB"]]},

  {"b":"oppo","n":"Oppo Reno13 5G","s":{"Display":"6.59\" AMOLED","Chip":"Dimensity 8350","Camera":"50MP","Battery":"5600mAh"},"v":[["256GB","12GB"],["512GB","12GB"]]},
  {"b":"oppo","n":"Oppo Reno13 F","s":{"Display":"6.67\" AMOLED, 120Hz","Camera":"50MP","Battery":"5800mAh"},"v":[["256GB","8GB"]]},

  {"b":"realme","n":"Realme 14 Pro+ 5G","s":{"Display":"6.83\" AMOLED","Chip":"Snapdragon 7s Gen 3","Camera":"50MP periscope","Battery":"6000mAh"},"v":[["256GB","8GB"],["256GB","12GB"]]},
  {"b":"realme","n":"Realme C75","s":{"Display":"6.72\"","Chip":"Helio G92 Max","Camera":"50MP","Battery":"6000mAh"},"v":[["128GB","8GB"],["256GB","8GB"]]},
  {"b":"realme","n":"Realme Note 60","s":{"Display":"6.74\"","Chip":"Unisoc T612","Camera":"32MP","Battery":"5000mAh"},"v":[["128GB","4GB"],["128GB","6GB"]]},

  {"b":"google","n":"Google Pixel 10 Pro","s":{"Display":"6.3\" OLED, 120Hz","Chip":"Tensor G5","Camera":"50MP triple"},"v":[["256GB","16GB"],["512GB","16GB"]]},
  {"b":"google","n":"Google Pixel 10","s":{"Display":"6.3\" OLED, 120Hz","Chip":"Tensor G5","Camera":"48MP triple"},"v":[["128GB","12GB"],["256GB","12GB"]]},
  {"b":"google","n":"Google Pixel 9 Pro","s":{"Display":"6.3\" OLED, 120Hz","Chip":"Tensor G4","Camera":"50MP triple","Battery":"4700mAh"},"v":[["128GB","16GB"],["256GB","16GB"]]},
  {"b":"google","n":"Google Pixel 9a","s":{"Display":"6.3\" OLED, 120Hz","Chip":"Tensor G4","Camera":"48MP","Battery":"5100mAh"},"v":[["128GB","8GB"],["256GB","8GB"]]},
  {"b":"google","n":"Google Pixel 8 Pro","c":"used","s":{"Display":"6.7\" OLED, 120Hz","Chip":"Tensor G3","Camera":"50MP triple","Battery":"5050mAh"},"v":[["128GB","12GB"],["256GB","12GB"]]},

  {"b":"oneplus","n":"OnePlus 13","s":{"Display":"6.82\" AMOLED, 120Hz","Chip":"Snapdragon 8 Elite","Camera":"50MP Hasselblad triple","Battery":"6000mAh"},"v":[["256GB","12GB"],["512GB","16GB"]]},
  {"b":"oneplus","n":"OnePlus 13R","s":{"Display":"6.78\" AMOLED, 120Hz","Chip":"Snapdragon 8 Gen 3","Camera":"50MP triple","Battery":"6000mAh"},"v":[["256GB","12GB"]]}
  ]$json$;
begin
  for p in select * from jsonb_array_elements(phones) loop
    i := i + 1;
    nm := case when p->>'b' in ('apple','samsung') then (select name from shop.brands where slug = p->>'b') || ' ' || (p->>'n') else p->>'n' end;
    insert into shop.products (slug, name, brand_id, category_id, condition, specs, featured)
    values (
      trim(both '-' from regexp_replace(lower(nm), '[^a-z0-9]+', '-', 'g')),
      nm,
      (select id from shop.brands where slug = p->>'b'),
      (select id from shop.categories where slug = 'mobiles'),
      coalesce(p->>'c', 'new'),
      p->'s',
      i <= 8
    )
    on conflict (slug) do nothing
    returning id into pid;

    continue when pid is null;
    for v in select * from jsonb_array_elements(p->'v') loop
      insert into shop.product_variants (product_id, storage, ram, sort)
      values (pid, v->>0, v->>1, (select count(*) from shop.product_variants where product_id = pid));
    end loop;
    pid := null;
  end loop;
end $$;

commit;
