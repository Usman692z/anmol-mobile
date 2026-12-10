-- Sale end date: after this day (Pakistan time) the "was" price comes back as the price.
alter table shop.product_variants add column if not exists sale_ends date;

create or replace function shop.end_sales() returns int
language sql security definer set search_path = '' as $$
  with done as (
    update shop.product_variants
       set price = coalesce(old_price, price), old_price = null, sale_ends = null
     where sale_ends < (now() at time zone 'Asia/Karachi')::date
    returning 1
  )
  select count(*)::int from done;
$$;
revoke all on function shop.end_sales() from public, anon, authenticated;

-- Every night at 00:05 Pakistan time (19:05 UTC). The store's cached catalogue refreshes within minutes.
create extension if not exists pg_cron;
select cron.unschedule('shop-end-sales') where exists (select 1 from cron.job where jobname = 'shop-end-sales');
select cron.schedule('shop-end-sales', '5 19 * * *', 'select shop.end_sales()');
