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
