-- ================================================================
--   ANMOL MOBILE — COPY OLD DATA INTO NEW `shop` SCHEMA
--   Run AFTER shop-schema.sql. Read-only on public.* (old site keeps working).
--   Safe to re-run: skips products whose slug already exists.
--
--   Old public.products: one row per product, text brand/category,
--   storage/ram/camera/battery columns, single image_url.
--   New: each old row → shop.products + 1 variant + specs JSON + 1 image.
-- ================================================================

create or replace function pg_temp.slugify(t text) returns text language sql immutable as $$
  select trim(both '-' from regexp_replace(lower(coalesce(t,'')), '[^a-z0-9]+', '-', 'g'))
$$;

-- Categories & brands from the distinct text values in use
insert into shop.categories (slug, name, icon)
select distinct on (pg_temp.slugify(category)) pg_temp.slugify(category),
  case lower(trim(category)) when 'iphone' then 'iPhone' else initcap(trim(category)) end,
  case when category ilike '%used%' then 'refurbished'
       when category ilike '%access%' or category ilike '%audio%' then 'headphones'
       when category ilike '%watch%' then 'watch'
       when category ilike '%charg%' or category ilike '%cable%' then 'charger'
       else 'smartphone' end
from public.products where coalesce(trim(category),'') <> ''
on conflict (slug) do nothing;

insert into shop.brands (slug, name)
select distinct on (pg_temp.slugify(brand)) pg_temp.slugify(brand), trim(brand)
from public.products where coalesce(trim(brand),'') <> ''
on conflict (slug) do nothing;

-- Products + variant + image
do $$
declare r record; new_id bigint; s text;
begin
  for r in select * from public.products order by created_at loop
    s := pg_temp.slugify(r.name || ' ' || coalesce(r.storage,'') || ' ' || coalesce(r.condition,''));
    continue when exists (select 1 from shop.products where slug = s);

    insert into shop.products (slug, name, brand_id, category_id, condition, description, specs, badge, created_at)
    values (
      s, r.name,
      (select id from shop.brands where slug = pg_temp.slugify(r.brand)),
      (select id from shop.categories where slug = pg_temp.slugify(r.category)),
      case when r.condition ilike 'used%' then 'used' when r.condition ilike '%open%' then 'open_box' else 'new' end,
      r.description,
      jsonb_strip_nulls(jsonb_build_object('Storage', r.storage, 'RAM', r.ram, 'Camera', r.camera, 'Battery', r.battery)),
      nullif(r.badge, ''),
      r.created_at
    ) returning id into new_id;

    insert into shop.product_variants (product_id, storage, ram, price, old_price)
    values (new_id, r.storage, r.ram, r.price, nullif(r.old_price, 0));

    if coalesce(r.image_url, '') <> '' then
      insert into shop.product_images (product_id, url, alt, sort) values (new_id, r.image_url, r.name, 0);
    end if;
  end loop;
end $$;

-- Result check
select (select count(*) from public.products) as old_products,
       (select count(*) from shop.products)   as new_products,
       (select count(*) from shop.categories) as categories,
       (select count(*) from shop.brands)     as brands;
