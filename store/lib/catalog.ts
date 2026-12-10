import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicDb } from "./supabase";
import type { Banner, Brand, Category, DeliveryRate, Product, Variant } from "./types";

const SELECT = `id, slug, name, condition, description, specs, warranty, featured, created_at,
  brand:brands(name, slug), category:categories(slug, name),
  images:product_images(url, alt, sort),
  variants:product_variants(id, storage, ram, color, price, old_price, sale_ends, stock, sort)`;

type Row = {
  id: number; slug: string; name: string; condition: Product["condition"]; description: string | null;
  specs: Record<string, string> | null; warranty: string | null; featured: boolean; created_at: string;
  brand: { name: string; slug: string } | null; category: { slug: string; name: string } | null;
  images: { url: string; alt: string | null; sort: number }[];
  variants: (Variant & { sort: number })[];
};

// ponytail: whole catalogue in one cached query, filtered in JS — fine for a few hundred products;
// move filters into SQL if the catalogue grows past ~2,000.
export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { data, error } = await publicDb().from("products").select(SELECT).order("created_at", { ascending: false });
  if (error) throw error;
  return (data as unknown as Row[]).map((r) => {
    const images = [...r.images].sort((a, b) => a.sort - b.sort).map(({ url, alt }) => ({ url, alt }));
    return {
      id: r.id, slug: r.slug, name: r.name, condition: r.condition, description: r.description,
      specs: r.specs ?? {}, warranty: r.warranty, featured: r.featured, createdAt: r.created_at,
      brand: r.brand?.name ?? null, brandSlug: r.brand?.slug ?? null, category: r.category,
      image: images[0]?.url ?? null, images,
      variants: [...r.variants].sort((a, b) => a.sort - b.sort || a.price - b.price),
      onCall: r.variants.length === 0,
    };
  });
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await publicDb().from("categories").select("id, slug, name, icon").order("sort");
  if (error) throw error;
  return data;
}

export async function getDeliveryRates(): Promise<DeliveryRate[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await publicDb().from("delivery_rates").select("city, charge, eta_days").order("city");
  if (error) throw error;
  return data;
}

export async function getBrands(): Promise<Brand[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { data, error } = await publicDb().from("brands").select("slug, name, logo_url").order("sort").limit(10);
  if (error) throw error;
  return data;
}

export async function getBanners(): Promise<Banner[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { data, error } = await publicDb().from("banners").select("id, title, subtitle, tag, image_url, mobile_image_url, link, ends_at").order("sort");
  if (error) throw error;
  return data;
}

// ---------- pure helpers ----------

export const cheapest = (p: Product) => p.variants.reduce((a, b) => (b.price < a.price ? b : a));
export const isDeal = (p: Product) => p.variants.some((v) => v.old_price && v.old_price > v.price);
export const inStock = (p: Product) => p.variants.some((v) => v.stock !== 0);

export type Filters = {
  brand?: string; condition?: string; sort?: string; q?: string;
  min?: string; max?: string; ram?: string; storage?: string; pta?: string; warranty?: string; stock?: string;
};
const FILTER_KEYS = ["brand", "condition", "sort", "q", "min", "max", "ram", "storage", "pta", "warranty", "stock"] as const;
export const parseFilters = (sp: Record<string, string | string[] | undefined>): Filters =>
  Object.fromEntries(FILTER_KEYS.map((k) => [k, one(sp[k])?.trim() || undefined]));

// PTA and warranty type aren't DB columns: PTA comes from the "PTA" spec, warranty type from the warranty text.
export const ptaOf = (p: Product) => {
  const v = p.specs.PTA ?? p.specs.pta;
  return v ? (/non/i.test(v) ? "non-pta" : "pta") : null;
};
export const warrantyOf = (p: Product) => (!p.warranty ? null : /official|company|brand/i.test(p.warranty) ? "official" : "shop");

export function filterProducts(list: Product[], f: Filters) {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const min = Number(f.min) || 0, max = Number(f.max) || Infinity;
  const out = list.filter((p) => {
    const vs = p.variants.filter((v) =>
      v.price >= min && v.price <= max && (!f.ram || v.ram === f.ram) && (!f.storage || v.storage === f.storage) && (f.stock !== "in" || v.stock !== 0));
    // unpriced products only match when no price/option filter is set
    return (p.onCall ? !(f.min || f.max || f.ram || f.storage || f.stock === "in") : vs.length > 0) &&
      (!f.brand || p.brandSlug === f.brand) &&
      (!f.condition || p.condition === f.condition) &&
      (!f.pta || ptaOf(p) === f.pta) &&
      (!f.warranty || warrantyOf(p) === f.warranty) &&
      words.every((w) => `${p.name} ${p.brand ?? ""} ${p.category?.name ?? ""}`.toLowerCase().includes(w));
  });
  const price = (p: Product) => cheapest(p).price;
  const onCallLast = (a: Product, b: Product) => Number(a.onCall) - Number(b.onCall);
  if (f.sort === "price-asc") out.sort((a, b) => onCallLast(a, b) || (a.onCall ? 0 : price(a) - price(b)));
  else if (f.sort === "price-desc") out.sort((a, b) => onCallLast(a, b) || (a.onCall ? 0 : price(b) - price(a)));
  else if (f.sort !== "newest") out.sort((a, b) => Number(b.featured) - Number(a.featured)); // stable: newest within groups
  return out;
}

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
