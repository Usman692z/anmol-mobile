-- Delivery rates are optional. A city with no rate (and no '*' default) gets
-- delivery_charge = null on the order: "to be confirmed", never shown as free.
alter table shop.orders alter column delivery_charge drop not null;
alter table shop.orders alter column delivery_charge drop default;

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
  -- no rate for the city (and no '*' default) = shop confirms the charge on call: stays null

  insert into shop.customers (name, phone, city) values (trim(p_name), v_phone, v_city)
  on conflict (phone) do update set name = excluded.name, city = excluded.city
  returning id into v_customer;

  v_number := 'AM' || nextval('shop.order_number_seq');
  insert into shop.orders (order_number, customer_id, user_id, customer_name, phone, city, address, notes,
                           subtotal, delivery_charge, total)
  values (v_number, v_customer, auth.uid(), trim(p_name), v_phone, v_city, trim(p_address), nullif(trim(p_notes), ''),
          v_subtotal, v_delivery, v_subtotal + coalesce(v_delivery, 0))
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

  return query select v_number, v_subtotal + coalesce(v_delivery, 0);
end $$;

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
  o as (select (created_at at time zone 'Asia/Karachi')::date as day, sum(total - coalesce(delivery_charge, 0)) as amt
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
