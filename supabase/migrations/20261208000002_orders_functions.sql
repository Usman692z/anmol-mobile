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
