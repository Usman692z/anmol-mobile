// ponytail: Phase 0 placeholder so the design can be reviewed; Phase 1 replaces this with Supabase `shop` queries.
import type { Category, Product } from "./types";

export const categories: Category[] = [
  { id: 1, slug: "mobiles", name: "Mobiles", icon: "smartphone" },
  { id: 2, slug: "used-phones", name: "Used Phones", icon: "refurbished" },
  { id: 3, slug: "tablets", name: "Tablets", icon: "tablet" },
  { id: 4, slug: "smartwatches", name: "Smartwatches", icon: "watch" },
  { id: 5, slug: "audio", name: "Earbuds & Audio", icon: "headphones" },
  { id: 6, slug: "chargers", name: "Chargers & Cables", icon: "charger" },
  { id: 7, slug: "covers", name: "Covers & Protectors", icon: "shield" },
];

const v = (id: number, storage: string | null, price: number, old_price: number | null = null, stock: number | null = null) =>
  ({ id, storage, ram: null, color: null, price, old_price, stock });

export const products: Product[] = [
  { id: 1, slug: "iphone-15-pro-max", name: "Apple iPhone 15 Pro Max", brand: "Apple", condition: "new", badge: null, image: null,
    variants: [v(1, "256GB", 419999, 489999), v(2, "512GB", 469999)] },
  { id: 2, slug: "galaxy-s24-ultra", name: "Samsung Galaxy S24 Ultra", brand: "Samsung", condition: "new", badge: null, image: null,
    variants: [v(3, "256GB", 389999, 449999)] },
  { id: 3, slug: "iphone-13-used", name: "Apple iPhone 13", brand: "Apple", condition: "used", badge: null, image: null,
    variants: [v(4, "128GB", 189999, 219999)] },
  { id: 4, slug: "galaxy-a54", name: "Samsung Galaxy A54 5G", brand: "Samsung", condition: "new", badge: null, image: null,
    variants: [v(5, "128GB", 89999, 109999)] },
  { id: 5, slug: "airpods-pro-2", name: "Apple AirPods Pro (2nd Gen)", brand: "Apple", condition: "new", badge: null, image: null,
    variants: [v(6, null, 49999)] },
  { id: 6, slug: "redmi-note-13", name: "Xiaomi Redmi Note 13", brand: "Xiaomi", condition: "new", badge: null, image: null,
    variants: [v(7, "128GB", 54999), v(8, "256GB", 61999)] },
  { id: 7, slug: "infinix-hot-40", name: "Infinix Hot 40 Pro", brand: "Infinix", condition: "open_box", badge: null, image: null,
    variants: [v(9, "256GB", 39999, 44999)] },
  { id: 8, slug: "galaxy-watch-6", name: "Samsung Galaxy Watch 6", brand: "Samsung", condition: "new", badge: null, image: null,
    variants: [v(10, null, 69999, null, 0)] },
];
