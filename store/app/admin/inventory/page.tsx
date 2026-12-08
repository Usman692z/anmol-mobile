import Link from "next/link";
import { Card, Empty, Notices, PageHead, Th, inputClass } from "@/components/admin/ui";
import { getAdmin, pkTime } from "@/lib/admin";
import { formatPKR } from "@/lib/format";

export const metadata = { title: "Inventory" };

const FILTERS = { in: "In stock", low: "Low (1-2)", out: "Out of stock", all: "All" } as const;
type Row = {
  id: number; storage: string | null; ram: string | null; color: string | null; price: number | null; cost: number | null; stock: number | null;
  products: { id: number; name: string }; stock_units: { id: number; imei: string }[];
};

export default async function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  const sp = await searchParams;
  const filter = (typeof sp.filter === "string" && sp.filter in FILTERS ? sp.filter : "in") as keyof typeof FILTERS;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()*]/g, "") : "";
  const { db } = await getAdmin();

  // An IMEI search shows that phone's story: bought when, from whom, sold where
  const { data: unit } = q ? await db.from("stock_units")
    .select("imei, status, cost, created_at, sold_at, order_id, product_variants(storage, color, products(name)), purchases(suppliers(name)), sale_items!stock_units_sale_item_id_fkey(sale_id, sales(invoice_no))")
    .eq("imei", q.toUpperCase()).maybeSingle() : { data: null };

  let query = db.from("product_variants")
    .select("id, storage, ram, color, price, cost, stock, products!inner(id, name), stock_units(id, imei)")
    .eq("stock_units.status", "in_stock").eq("active", true).order("product_id").order("sort");
  if (filter === "in") query = query.gt("stock", 0);
  if (filter === "low") query = query.gt("stock", 0).lte("stock", 2);
  if (filter === "out") query = query.eq("stock", 0);
  if (q && !unit) for (const w of q.split(/\s+/).slice(0, 5)) query = query.ilike("products.name", `%${w}%`);
  const { data } = await query.limit(500);
  const rows = (data ?? []) as unknown as Row[];
  const units = rows.reduce((s, r) => s + (r.stock ?? 0), 0);
  const atCost = rows.reduce((s, r) => s + (r.stock ?? 0) * (r.cost ?? 0), 0);
  const atPrice = rows.reduce((s, r) => s + (r.stock ?? 0) * (r.price ?? 0), 0);
  const href = (f: string) => `/admin/inventory?filter=${f}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  const v = unit?.product_variants as unknown as { storage: string | null; color: string | null; products: { name: string } } | null;
  const sale = unit?.sale_items as unknown as { sale_id: number; sales: { invoice_no: string } } | null;
  const supplier = (unit?.purchases as unknown as { suppliers: { name: string } | null } | null)?.suppliers?.name;

  return (
    <>
      <PageHead title="Inventory" sub="What's on the shelf, what it cost, and which phones (IMEIs) are in the shop.">
        <Link href="/admin/stock-in" className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark">Stock in</Link>
      </PageHead>
      <Notices searchParams={searchParams} />

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Card><p className="text-xl font-bold">{units}</p><p className="text-sm text-muted">pieces {filter === "all" ? "" : `(${FILTERS[filter].toLowerCase()})`}</p></Card>
        <Card><p className="text-xl font-bold">{formatPKR(atCost)}</p><p className="text-sm text-muted">stock value at cost</p></Card>
        <Card><p className="text-xl font-bold">{formatPKR(atPrice)}</p><p className="text-sm text-muted">at sale price</p></Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {Object.entries(FILTERS).map(([k, label]) => (
            <Link key={k} href={href(k)} aria-current={k === filter ? "page" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${k === filter ? "bg-ink text-white" : "text-muted hover:bg-white"}`}>{label}</Link>
          ))}
        </div>
        <form action="/admin/inventory" className="flex gap-2">
          <input type="hidden" name="filter" value={filter} />
          <input name="q" defaultValue={q} placeholder="IMEI or product name" aria-label="Search inventory" className={`${inputClass} w-64`} />
          <button className="inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink">Find</button>
        </form>
      </div>

      {unit && (
        <Card className="mb-4 border-brand/40">
          <p className="font-mono text-sm">IMEI {unit.imei}</p>
          <p className="mt-1 text-lg font-semibold">{v?.products.name} {[v?.storage, v?.color].filter(Boolean).join(" · ")}</p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            <li>Came in {pkTime(unit.created_at)}{supplier && ` from ${supplier}`}{unit.cost !== null && `, cost ${formatPKR(unit.cost)}`}</li>
            {unit.status === "in_stock" ? <li className="font-semibold text-success">In the shop now</li> : (
              <li className="font-semibold text-ink">
                Sold {unit.sold_at && pkTime(unit.sold_at)}{" "}
                {sale ? <Link href={`/admin/sales/${sale.sale_id}`} className="text-brand">on {sale.sales.invoice_no}</Link>
                  : unit.order_id ? <Link href={`/admin/orders/${unit.order_id}`} className="text-brand">with an online order</Link> : null}
              </li>
            )}
          </ul>
        </Card>
      )}

      {rows.length ? (
        <Card className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="border-b border-line bg-surface"><tr><Th>Product</Th><Th className="text-right">Stock</Th><Th className="text-right">Cost</Th><Th className="text-right">Price</Th><Th className="text-right">Value at cost</Th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-3 py-2.5">
                      <Link href={`/admin/products/${r.products.id}`} className="font-medium hover:text-brand">{r.products.name}</Link>
                      <span className="text-muted"> {[r.storage, r.ram, r.color].filter(Boolean).join(" · ")}</span>
                      {r.stock_units.length > 0 && (
                        <details className="mt-1 text-xs">
                          <summary className="cursor-pointer text-brand">{r.stock_units.length} IMEI</summary>
                          <p className="mt-1 font-mono leading-5 text-muted">{r.stock_units.map((u) => u.imei).join(", ")}</p>
                        </details>
                      )}
                    </td>
                    <td className={`px-3 py-2.5 text-right font-semibold ${r.stock === 0 ? "text-sale" : ""}`}>{r.stock ?? "—"}</td>
                    <td className="px-3 py-2.5 text-right">{r.cost !== null ? formatPKR(r.cost) : "—"}</td>
                    <td className="px-3 py-2.5 text-right">{r.price !== null ? formatPKR(r.price) : "—"}</td>
                    <td className="px-3 py-2.5 text-right">{r.cost !== null && r.stock ? formatPKR(r.cost * r.stock) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : !unit && <Empty>{filter === "in" ? "Nothing in stock yet. Add stock from Stock in." : "Nothing here."}</Empty>}
    </>
  );
}
