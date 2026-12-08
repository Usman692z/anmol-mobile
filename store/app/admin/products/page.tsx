import Link from "next/link";
import Form from "next/form";
import { Plus, Search, Smartphone } from "lucide-react";
import { Card, Empty, Notices, PageHead, Th, inputClass } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { formatPKR } from "@/lib/format";
import { toggleProduct } from "../actions";

export const metadata = { title: "Products" };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

type Row = {
  id: number; name: string; active: boolean; condition: string;
  brands: { name: string } | null; categories: { name: string } | null;
  product_variants: { price: number | null; stock: number | null; active: boolean }[];
  product_images: { url: string; sort: number }[];
};

export default async function Products({ searchParams }: PageProps<"/admin/products">) {
  const sp = await searchParams;
  const q = one(sp.q).trim().toLowerCase();
  const filter = one(sp.filter);
  const cat = one(sp.category);
  const { db } = await getAdmin();
  const [{ data }, { data: cats }] = await Promise.all([
    db.from("products").select("id, name, active, condition, brands(name), categories(id, name), category_id, product_variants(price, stock, active), product_images(url, sort)").order("name"),
    db.from("categories").select("id, name").order("sort"),
  ]);

  // ponytail: filtering in JS over the whole catalogue; move to SQL past a few thousand products
  const rows = ((data ?? []) as unknown as (Row & { category_id: number | null })[]).filter((p) => {
    const vs = p.product_variants.filter((v) => v.active);
    if (q && !p.name.toLowerCase().includes(q)) return false;
    if (cat && String(p.category_id) !== cat) return false;
    if (filter === "unpriced") return vs.some((v) => v.price === null);
    if (filter === "low") return vs.some((v) => v.stock !== null && v.stock <= 2);
    if (filter === "hidden") return !p.active;
    return true;
  });
  const query = (f: string) => `/admin/products?${new URLSearchParams({ ...(q && { q }), ...(cat && { category: cat }), ...(f && { filter: f }) })}`;

  return (
    <>
      <PageHead title="Products" sub="Set prices and stock here. A phone shows in the store once a variant has a price.">
        <Link href="/admin/products/new" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark"><Plus size={16} /> Add product</Link>
      </PageHead>
      <Notices searchParams={searchParams} />
      <Card>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto" aria-label="Filter">
            {[["", "All"], ["unpriced", "Needs price"], ["low", "Low stock"], ["hidden", "Hidden"]].map(([f, label]) => (
              <Link key={f} href={query(f)} aria-current={f === filter ? "page" : undefined}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${f === filter ? "bg-ink text-white" : "text-muted hover:bg-surface"}`}>{label}</Link>
            ))}
          </nav>
          <Form action="/admin/products" className="flex gap-2">
            {filter && <input type="hidden" name="filter" value={filter} />}
            <select name="category" defaultValue={cat} aria-label="Category" className={`${inputClass} w-40`}>
              <option value="">All categories</option>
              {cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="relative w-full lg:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" className={`${inputClass} pl-9`} />
            </div>
            <button className="h-10 rounded-full border border-line px-4 text-sm font-semibold hover:border-ink">Go</button>
          </Form>
        </div>

        <p className="mt-3 text-xs text-muted">{rows.length} products</p>
        <div className="-mx-4 mt-2 overflow-x-auto md:-mx-5">
          {rows.length ? (
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-y border-line bg-surface"><tr><Th>Product</Th><Th>Category</Th><Th>Price</Th><Th>Stock</Th><Th>In store</Th></tr></thead>
              <tbody>
                {rows.map((p) => {
                  const vs = p.product_variants.filter((v) => v.active);
                  const prices = vs.map((v) => v.price).filter((n): n is number => n !== null);
                  const unpriced = vs.length - prices.length;
                  const tracked = vs.filter((v) => v.stock !== null);
                  const stock = tracked.reduce((s, v) => s + (v.stock ?? 0), 0);
                  const img = [...p.product_images].sort((a, b) => a.sort - b.sort)[0]?.url;
                  return (
                    <tr key={p.id} className="border-b border-line last:border-0 hover:bg-surface">
                      <td className="px-3 py-2.5">
                        <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element -- remote brand images, any host */}
                            {img ? <img src={img} alt="" className="h-full w-full object-contain p-1" /> : <Smartphone size={18} className="text-black/20" />}
                          </span>
                          <span className="min-w-0"><span className="line-clamp-1 font-semibold hover:text-brand">{p.name}</span>
                            <span className="text-xs text-muted">{p.brands?.name ?? "No brand"} · {vs.length} variant{vs.length === 1 ? "" : "s"}{p.condition !== "new" ? ` · ${p.condition.replace("_", " ")}` : ""}</span></span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{p.categories?.name ?? "—"}</td>
                      <td className="px-3 py-2.5">
                        {prices.length ? (Math.min(...prices) === Math.max(...prices) ? formatPKR(prices[0]) : `${formatPKR(Math.min(...prices))} – ${formatPKR(Math.max(...prices))}`) : <span className="text-muted">—</span>}
                        {unpriced > 0 && <p className="text-xs font-semibold text-sale">{unpriced} without price</p>}
                      </td>
                      <td className="px-3 py-2.5">{tracked.length ? <span className={stock <= 2 ? "font-semibold text-sale" : ""}>{stock}</span> : <span className="text-muted">Not tracked</span>}</td>
                      <td className="px-3 py-2.5">
                        <form action={toggleProduct}>
                          <input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={String(!p.active)} />
                          <input type="hidden" name="return" value={query(filter)} />
                          <button aria-label={p.active ? `Hide ${p.name}` : `Show ${p.name}`} title={p.active ? "Shown in store: click to hide" : "Hidden: click to show"}
                            className={`relative h-6 w-11 rounded-full transition-colors ${p.active ? "bg-success" : "bg-line"}`}>
                            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${p.active ? "left-[22px]" : "left-0.5"}`} />
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <div className="px-4 md:px-5"><Empty>No products match.</Empty></div>}
        </div>
      </Card>
    </>
  );
}
