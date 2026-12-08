"use server";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { ORDER_FLOW, bool, int, requireAdmin, slugify, str } from "@/lib/admin";

type Db = Awaited<ReturnType<typeof requireAdmin>>;

// A problem the admin can fix: shown back on the form as ?error=… (thrown errors are hidden in production)
class Oops extends Error {}
const fail = (msg: string): never => { throw new Oops(msg); };
const friendly = (m: string) =>
  /duplicate key/.test(m) ? "That name/slug is already used. Pick another." :
  /violates check constraint/.test(m) ? "A value isn't allowed (prices must be above 0, stock can't be negative)." : m;
const ok = <T,>(r: { error: { message: string } | null; data?: unknown }) => (r.error ? fail(friendly(r.error.message)) : (r.data as T));

// Store pages read cached data tagged "catalog": expire it so edits show at once
const touchStore = () => updateTag("catalog");

async function run(form: FormData, fn: (db: Db) => Promise<string | void>) {
  const db = await requireAdmin();
  const r = String(form.get("return") ?? "");
  const back = r.startsWith("/admin") ? r : "/admin";
  let dest: string | void;
  try {
    dest = await fn(db);
  } catch (e) {
    if (e instanceof Oops) redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(e.message)}`);
    throw e;
  }
  if (dest) redirect(dest);
}

/* ---------- orders ---------- */

export async function setOrderStatus(form: FormData) {
  return run(form, async (db) => {
    const id = Number(form.get("id"));
    const next = String(form.get("status"));
    const { status: from } = ok<{ status: string }>(await db.from("orders").select("status").eq("id", id).single());
    const allowed =
      (next === "cancelled" && from !== "delivered" && from !== "cancelled") ||
      ORDER_FLOW.indexOf(next as never) === ORDER_FLOW.indexOf(from as never) + 1;
    if (!allowed) fail(`Can't move an order from ${from} to ${next}.`);

    // only update if the status is still what we read, so two admins can't double-apply
    const changed = ok<unknown[]>(await db.from("orders").update({ status: next }).eq("id", id).eq("status", from).select("id"));
    if (changed.length && next === "cancelled") {
      // place_order took stock off; give it back.
      // ponytail: read-then-write per line; move into a DB function if two admins edit the same stock at once
      const items = ok<{ variant_id: number | null; qty: number }[]>(await db.from("order_items").select("variant_id, qty").eq("order_id", id));
      for (const it of items) {
        if (!it.variant_id) continue;
        const v = ok<{ stock: number | null } | null>(await db.from("product_variants").select("stock").eq("id", it.variant_id).maybeSingle());
        if (v && v.stock !== null) ok(await db.from("product_variants").update({ stock: v.stock + it.qty }).eq("id", it.variant_id));
      }
      touchStore();
    }
    return `/admin/orders/${id}?saved=1`;
  });
}

/* ---------- products ---------- */

function specsFrom(text: string | null) {
  // one "Label: value" per line
  const specs: Record<string, string> = {};
  for (const line of (text ?? "").split("\n")) {
    const i = line.indexOf(":");
    if (i > 0 && line.slice(i + 1).trim()) specs[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return specs;
}

export async function saveProduct(form: FormData) {
  return run(form, async (db) => {
    const id = int(form, "id");
    const name = str(form, "name") ?? fail("Name is required.");
    const row = {
      name,
      slug: slugify(str(form, "slug") ?? name),
      brand_id: int(form, "brand_id"),
      category_id: int(form, "category_id"),
      condition: str(form, "condition") ?? "new",
      warranty: str(form, "warranty"),
      badge: str(form, "badge"),
      description: str(form, "description"),
      specs: specsFrom(str(form, "specs")),
      featured: bool(form, "featured"),
      active: bool(form, "active"),
    };
    const { id: pid } = id
      ? ok<{ id: number }>(await db.from("products").update(row).eq("id", id).select("id").single())
      : ok<{ id: number }>(await db.from("products").insert(row).select("id").single());

    // variants: rows v0..vN; blank new rows skipped, ticked "remove" rows deleted
    const count = Number(form.get("variant_count") ?? 0);
    for (let i = 0; i < count; i++) {
      const vid = int(form, `v${i}_id`);
      const v = {
        storage: str(form, `v${i}_storage`), ram: str(form, `v${i}_ram`), color: str(form, `v${i}_color`),
        price: int(form, `v${i}_price`), old_price: int(form, `v${i}_old_price`), stock: int(form, `v${i}_stock`),
        active: bool(form, `v${i}_active`), sort: i,
      };
      if (v.old_price !== null && (v.price === null || v.old_price <= v.price)) v.old_price = null; // "was" price must be higher
      if (vid && bool(form, `v${i}_remove`)) ok(await db.from("product_variants").delete().eq("id", vid));
      else if (vid) ok(await db.from("product_variants").update(v).eq("id", vid));
      else if (v.storage || v.ram || v.color || v.price) ok(await db.from("product_variants").insert({ ...v, product_id: pid }));
    }

    // images: one URL per line, first = main photo
    const urls = (str(form, "images") ?? "").split("\n").map((s) => s.trim()).filter((s) => /^https:\/\//.test(s));
    ok(await db.from("product_images").delete().eq("product_id", pid));
    if (urls.length) ok(await db.from("product_images").insert(urls.map((url, sort) => ({ product_id: pid, url, alt: name, sort }))));

    touchStore();
    return `/admin/products/${pid}?saved=1`;
  });
}

export async function toggleProduct(form: FormData) {
  return run(form, async (db) => {
    ok(await db.from("products").update({ active: form.get("active") === "true" }).eq("id", Number(form.get("id"))));
    touchStore();
  });
}

export async function deleteProduct(form: FormData) {
  return run(form, async (db) => {
    // past orders keep their snapshot (order_items.product_id → null)
    ok(await db.from("products").delete().eq("id", Number(form.get("id"))));
    touchStore();
    return "/admin/products?deleted=1";
  });
}

/* ---------- categories, brands, banners, delivery ---------- */

const TABLES = ["categories", "brands", "banners", "delivery_rates"] as const;
type Table = (typeof TABLES)[number];
const BACK: Record<Table, string> = { categories: "/admin/catalog", brands: "/admin/catalog", banners: "/admin/banners", delivery_rates: "/admin/delivery" };

function tableOf(form: FormData): Table {
  const t = String(form.get("table")) as Table;
  return TABLES.includes(t) ? t : fail("Unknown table");
}

function rowFor(table: Table, form: FormData): Record<string, unknown> {
  switch (table) {
    case "categories": {
      const name = str(form, "name") ?? fail("Name is required.");
      return { name, slug: slugify(str(form, "slug") ?? name), icon: str(form, "icon"), sort: int(form, "sort") ?? 0, active: bool(form, "active") };
    }
    case "brands": {
      const name = str(form, "name") ?? fail("Name is required.");
      return { name, slug: slugify(str(form, "slug") ?? name), logo_url: str(form, "logo_url"), sort: int(form, "sort") ?? 0, active: bool(form, "active") };
    }
    case "banners": {
      // datetime-local has no zone: read it as Pakistan time
      const date = (k: string) => { const v = str(form, k); return v ? new Date(`${v}:00+05:00`).toISOString() : null; };
      return {
        title: str(form, "title") ?? fail("Title is required."), subtitle: str(form, "subtitle"), tag: str(form, "tag"),
        image_url: str(form, "image_url"), mobile_image_url: str(form, "mobile_image_url"), link: str(form, "link"),
        sort: int(form, "sort") ?? 0, active: bool(form, "active"), starts_at: date("starts_at"), ends_at: date("ends_at"),
      };
    }
    case "delivery_rates":
      return { city: str(form, "city") ?? fail("City is required."), charge: int(form, "charge") ?? 0, eta_days: str(form, "eta_days") };
  }
}

export async function saveRow(form: FormData) {
  return run(form, async (db) => {
    const table = tableOf(form);
    const id = int(form, "id");
    const row = rowFor(table, form);
    ok(id ? await db.from(table).update(row).eq("id", id) : await db.from(table).insert(row));
    touchStore();
    return `${BACK[table]}?saved=1`;
  });
}

export async function deleteRow(form: FormData) {
  return run(form, async (db) => {
    const table = tableOf(form);
    if (table === "delivery_rates" && form.get("city") === "*") fail("Keep the default (*) rate: it covers every other city.");
    ok(await db.from(table).delete().eq("id", Number(form.get("id"))));
    touchStore();
    return `${BACK[table]}?saved=1`;
  });
}
