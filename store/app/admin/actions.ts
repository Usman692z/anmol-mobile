"use server";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { ORDER_FLOW, PAY_METHODS, bool, int, normalizePhone, pkToday, requireAdmin, slugify, str } from "@/lib/admin";

type Db = Awaited<ReturnType<typeof requireAdmin>>;

// A problem the admin can fix: shown back on the form as ?error=… (thrown errors are hidden in production)
class Oops extends Error {}
const fail = (msg: string): never => { throw new Oops(msg); };
const friendly = (m: string) =>
  /customers_phone_key/.test(m) ? "A customer with this phone number already exists. Search for it on the Customers page." :
  /duplicate key/.test(m) ? "That name/slug is already used. Pick another." :
  /violates check constraint/.test(m) ? "A value isn't allowed (prices must be above 0, stock can't be negative)." :
  /stock_units_variant_id_fkey/.test(m) ? "This variant has phones (IMEIs) in the stock records, so it can't be removed. Untick \"On\" to hide it." : m;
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
      // phones given to this order go back on the shelf
      ok(await db.from("stock_units").update({ status: "in_stock", order_id: null, sold_at: null }).eq("order_id", id));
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
        price: int(form, `v${i}_price`), old_price: int(form, `v${i}_old_price`), stock: int(form, `v${i}_stock`), sku: str(form, `v${i}_sku`),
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

// One photo (already shrunk in the browser) → public URL. The product form saves the URL list.
export async function uploadPhoto(form: FormData): Promise<{ url?: string; error?: string }> {
  const db = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || !/^image\/(jpeg|png|webp)$/.test(file.type)) return { error: "Use a JPG, PNG or WebP photo." };
  if (file.size > 5 * 1024 * 1024) return { error: "Photo is over 5 MB." };
  const path = `${crypto.randomUUID()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
  const { error } = await db.storage.from("products").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) return { error: error.message };
  return { url: db.storage.from("products").getPublicUrl(path).data.publicUrl };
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
    ok(await db.from(table).delete().eq("id", Number(form.get("id"))));
    touchStore();
    return `${BACK[table]}?saved=1`;
  });
}

export async function attachImei(form: FormData) {
  return run(form, async (db) => {
    const id = Number(form.get("id"));
    const imei = (str(form, "imei") ?? fail("Scan or type the IMEI.")).toUpperCase();
    const items = ok<{ variant_id: number | null }[]>(await db.from("order_items").select("variant_id").eq("order_id", id));
    const variants = items.map((i) => i.variant_id).filter((v): v is number => v !== null);
    // stock was already taken off when the order was placed, so only mark the phone as sold
    const done = ok<unknown[]>(await db.from("stock_units").update({ status: "sold", order_id: id, sold_at: new Date().toISOString() })
      .eq("imei", imei).eq("status", "in_stock").in("variant_id", variants).select("id"));
    if (!done.length) fail(`IMEI ${imei} isn't in stock for a product in this order.`);
    return `/admin/orders/${id}?saved=1`;
  });
}

/* ---------- shop counter ---------- */

export type Hit = {
  variant_id: number; name: string; label: string | null; price: number | null; cost: number | null; stock: number | null;
  units: { id: number; imei: string }[]; unit?: { id: number; imei: string };
};
type VariantRow = {
  id: number; storage: string | null; ram: string | null; color: string | null; price: number | null; cost: number | null; stock: number | null;
  products: { name: string }; stock_units: { id: number; imei: string }[];
};
const HIT_SELECT = "id, storage, ram, color, price, cost, stock, products!inner(name), stock_units(id, imei)";
const toHit = (v: VariantRow): Hit => ({
  variant_id: v.id, name: v.products.name, label: [v.storage, v.ram, v.color].filter(Boolean).join(" · ") || null,
  price: v.price, cost: v.cost, stock: v.stock, units: v.stock_units,
});

// Scanner / search box: IMEI first, then barcode, then product name words
export async function findItems(q: string): Promise<{ hits: Hit[]; note?: string; exact?: boolean }> {
  const db = await requireAdmin();
  const code = q.trim();
  if (code.length < 2) return { hits: [] };
  const variants = () => db.from("product_variants").select(HIT_SELECT).eq("stock_units.status", "in_stock");

  const { data: unit } = await db.from("stock_units").select("id, imei, status, variant_id").eq("imei", code.toUpperCase()).maybeSingle();
  if (unit) {
    if (unit.status !== "in_stock") {
      const { data: sold } = await db.from("sale_items").select("sales(invoice_no)").eq("imei", unit.imei).order("id", { ascending: false }).limit(1).maybeSingle();
      const inv = (sold?.sales as { invoice_no?: string } | null)?.invoice_no;
      return { hits: [], note: `IMEI ${unit.imei} is already sold${inv ? ` on ${inv}` : " (online order)"}.` };
    }
    const { data: v } = await variants().eq("id", unit.variant_id).single();
    return { exact: true, hits: v ? [{ ...toHit(v as unknown as VariantRow), unit: { id: unit.id, imei: unit.imei } }] : [] };
  }

  const { data: bySku } = await variants().eq("sku", code);
  if (bySku?.length) return { exact: true, hits: (bySku as unknown as VariantRow[]).map(toHit) };

  let query = variants().eq("active", true);
  for (const w of code.replace(/[%,()*]/g, " ").split(/\s+/).filter(Boolean).slice(0, 5)) query = query.ilike("products.name", `%${w}%`);
  const { data } = await query.order("product_id").order("sort").limit(25);
  const hits = ((data ?? []) as unknown as VariantRow[]).map(toHit);
  return { hits, note: hits.length ? undefined : /^\d{8,}$/.test(code) ? `IMEI ${code} isn't in stock. Add it from Stock in first.` : "Nothing found." };
}

export type FormResult = { error?: string };
const payload = (form: FormData) => {
  try { return JSON.parse(String(form.get("payload") ?? "{}")); } catch { return {}; }
};

export async function posSale(_: FormResult, form: FormData): Promise<FormResult> {
  const db = await requireAdmin();
  const p = payload(form);
  // same rules as checkout's shop.normalize_phone, so one person = one customer record
  const phone = String(p.phone ?? "").trim() ? normalizePhone(String(p.phone)) : "";
  if (phone === null) return { error: "Enter a valid mobile number (03XXXXXXXXX) or leave it empty." };
  const { data, error } = await db.rpc("pos_sale", {
    p_name: p.name ?? "", p_phone: phone, p_items: p.items ?? [], p_discount: p.discount ?? 0,
    p_paid: p.paid ?? null, p_method: p.method in PAY_METHODS ? p.method : "cash", p_note: p.note ?? "",
  });
  if (error) return { error: friendly(error.message) };
  touchStore();
  redirect(`/admin/sales/${data}?print=1`);
}

export async function stockIn(_: FormResult, form: FormData): Promise<FormResult> {
  const db = await requireAdmin();
  const p = payload(form);
  let supplier: number | null = p.supplier_id ? Number(p.supplier_id) : null;
  if (!supplier && p.new_supplier?.trim()) {
    const { data, error } = await db.from("suppliers").insert({ name: p.new_supplier.trim(), phone: p.new_supplier_phone?.trim() || null }).select("id").single();
    if (error) return { error: friendly(error.message) };
    supplier = data.id;
  }
  const { error } = await db.rpc("stock_in", {
    p_supplier: supplier, p_items: p.items ?? [], p_paid: Number(p.paid) || 0,
    p_method: p.method in PAY_METHODS ? p.method : "cash", p_note: p.note ?? "",
  });
  if (error) return { error: friendly(error.message) };
  touchStore();
  redirect("/admin/inventory?saved=1");
}

export async function posReturn(form: FormData) {
  return run(form, async (db) => {
    const method = String(form.get("method"));
    ok(await db.rpc("pos_return", {
      p_item: Number(form.get("item_id")), p_qty: int(form, "qty") ?? 1, p_refund: int(form, "refund") ?? 0,
      p_method: method === "credit" || method in PAY_METHODS ? method : "cash", p_note: str(form, "note") ?? "",
    }));
    touchStore();
    return `/admin/sales/${Number(form.get("sale_id"))}?saved=1`;
  });
}

// Khata payments, opening balances, expenses and other cash in
export async function ledgerEntry(form: FormData) {
  return run(form, async (db) => {
    const amount = int(form, "amount") ?? fail("Enter an amount.");
    if (amount <= 0) fail("Enter an amount.");
    const method = String(form.get("method") ?? "cash");
    const customer_id = int(form, "customer_id"), supplier_id = int(form, "supplier_id");
    const row = { customer_id, supplier_id, method: method in PAY_METHODS ? method : "cash", note: str(form, "note") };
    const kind = String(form.get("kind"));
    const entry =
      kind === "payment" && customer_id ? { kind, due: -amount, cash: amount } :     // customer pays off udhaar
      kind === "payment" && supplier_id ? { kind, due: -amount, cash: -amount } :    // we pay the dealer
      kind === "opening" && (customer_id || supplier_id) ? { kind, due: amount, cash: 0 } :
      kind === "expense" ? { kind, due: 0, cash: -amount } :
      kind === "cash_in" ? { kind, due: 0, cash: amount } : fail("Unknown entry.");
    ok(await db.from("ledger").insert({ ...row, ...entry }));
    const back = String(form.get("return") ?? "");
    return back.startsWith("/admin") ? `${back}${back.includes("?") ? "&" : "?"}saved=1` : "/admin/cashbook?saved=1";
  });
}

export async function saveSupplier(form: FormData) {
  return run(form, async (db) => {
    const row = { name: str(form, "name") ?? fail("Name is required."), phone: str(form, "phone"), note: str(form, "note") };
    const id = int(form, "id");
    const { id: sid } = id
      ? ok<{ id: number }>(await db.from("suppliers").update(row).eq("id", id).select("id").single())
      : ok<{ id: number }>(await db.from("suppliers").insert(row).select("id").single());
    return `/admin/khata/supplier/${sid}?saved=1`;
  });
}

/* ---------- customers (one per phone number) ---------- */

export type CustomerHit = { id: number; name: string; city: string | null; balance: number };

export async function findCustomer(phone: string): Promise<CustomerHit | null> {
  const db = await requireAdmin();
  const p = normalizePhone(phone);
  if (!p) return null;
  const { data: c } = await db.from("customers").select("id, name, city").eq("phone", p).maybeSingle();
  if (!c) return null;
  const { data: b } = await db.from("customer_balances").select("balance").eq("id", c.id).maybeSingle();
  return { ...c, balance: Number(b?.balance ?? 0) };
}

export async function saveCustomer(form: FormData) {
  return run(form, async (db) => {
    const phone = normalizePhone(str(form, "phone") ?? "") ?? fail("Enter a valid mobile number (03XXXXXXXXX).");
    const row = { name: str(form, "name") ?? fail("Name is required."), phone, city: str(form, "city"), email: str(form, "email") };
    const id = int(form, "id");
    const { id: cid } = id
      ? ok<{ id: number }>(await db.from("customers").update(row).eq("id", id).select("id").single())
      : ok<{ id: number }>(await db.from("customers").insert(row).select("id").single());
    return `/admin/khata/customer/${cid}?saved=1`;
  });
}

/* ---------- prices (bulk) ---------- */

export async function savePrices(form: FormData) {
  return run(form, async (db) => {
    for (const raw of form.getAll("id")) {
      const id = Number(raw);
      if (!Number.isInteger(id)) continue;
      const price = int(form, `p_${id}`);
      let old_price = int(form, `o_${id}`);
      if (old_price !== null && (price === null || old_price <= price)) old_price = null; // "was" price must be higher
      const date = str(form, `e_${id}`);
      const sale_ends = old_price !== null && date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null; // an end date only means something on a sale
      if (`${price ?? ""}|${old_price ?? ""}|${sale_ends ?? ""}` === form.get(`was_${id}`)) continue; // unchanged: skip the write
      if (sale_ends && sale_ends < pkToday()) fail(`Sale end date ${sale_ends} has already passed. Pick today or a later day.`);
      ok(await db.from("product_variants").update({ price, old_price, sale_ends }).eq("id", id));
    }
    touchStore();
    return "/admin/prices?saved=1";
  });
}

/* ---------- admin users ---------- */

export async function addAdmin(form: FormData) {
  return run(form, async (db) => {
    const email = str(form, "email");
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) fail("Type a valid email.");
    ok(await db.rpc("add_admin", { p_email: email }));
    return "/admin/users?saved=1";
  });
}

export async function removeAdmin(form: FormData) {
  return run(form, async (db) => {
    ok(await db.rpc("remove_admin", { p_user: String(form.get("user_id")) }));
    return "/admin/users?deleted=1";
  });
}
