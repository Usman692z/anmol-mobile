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
