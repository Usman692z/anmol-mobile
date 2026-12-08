import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { Submit } from "@/components/admin/client";
import { Card, Field, Notices, Select, Toggle, inputClass } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { deleteProduct, saveProduct } from "../../actions";

export const metadata = { title: "Edit product" };
const BLANK_ROWS = 3; // empty variant rows for adding new ones

type Variant = { id: number; storage: string | null; ram: string | null; color: string | null; price: number | null; old_price: number | null; stock: number | null; sku: string | null; active: boolean };

export default async function ProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const isNew = id === "new";
  const { db } = await getAdmin();
  const [{ data: p }, { data: brands }, { data: cats }] = await Promise.all([
    isNew ? Promise.resolve({ data: null }) :
      db.from("products").select("*, product_variants(*), product_images(url, sort)").eq("id", Number(id)).maybeSingle(),
    db.from("brands").select("id, name").order("name"),
    db.from("categories").select("id, name").order("sort"),
  ]);
  if (!isNew && !p) notFound();

  const variants: Variant[] = [...(p?.product_variants ?? [])].sort((a: { sort: number }, b: { sort: number }) => a.sort - b.sort);
  const rows: (Variant | null)[] = [...variants, ...Array(BLANK_ROWS).fill(null)];
  const images = [...(p?.product_images ?? [])].sort((a: { sort: number }, b: { sort: number }) => a.sort - b.sort).map((i: { url: string }) => i.url).join("\n");
  const specs = Object.entries((p?.specs ?? {}) as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join("\n");
  const ret = isNew ? "/admin/products/new" : `/admin/products/${id}`;

  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft size={16} /> Products</Link>
      <Notices searchParams={searchParams} />
      <form action={saveProduct} className="space-y-6">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <input type="hidden" name="return" value={ret} />
        <input type="hidden" name="variant_count" value={rows.length} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{isNew ? "Add product" : p.name}</h1>
          <div className="flex items-center gap-3">
            {!isNew && <Link href={`/product/${p.slug}`} target="_blank" className="flex items-center gap-1 text-sm text-muted hover:text-ink">View in store <ExternalLink size={13} /></Link>}
            <Submit>Save product</Submit>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="space-y-4 lg:col-span-2">
            <h2 className="font-semibold">Details</h2>
            <Field label="Name" name="name" required defaultValue={p?.name ?? ""} placeholder="Samsung Galaxy S25 Ultra" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Brand" name="brand_id" defaultValue={p?.brand_id ?? ""}>
                <option value="">No brand</option>
                {brands?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
              <Select label="Category" name="category_id" defaultValue={p?.category_id ?? ""}>
                <option value="">No category</option>
                {cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Select label="Condition" name="condition" defaultValue={p?.condition ?? "new"}>
                <option value="new">New</option><option value="used">Used</option><option value="open_box">Open box</option>
              </Select>
              <Field label="Warranty" name="warranty" defaultValue={p?.warranty ?? ""} placeholder="1 year official warranty" />
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-muted">Description</span>
              <textarea name="description" rows={3} defaultValue={p?.description ?? ""} className={`${inputClass} h-auto py-2`} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-muted">Specs: one per line, &quot;Label: value&quot;</span>
              <textarea name="specs" rows={7} defaultValue={specs} placeholder={"Display: 6.8\" AMOLED\nPTA: Approved\nBattery: 5000 mAh"} className={`${inputClass} h-auto py-2 font-mono text-xs`} />
              <span className="mt-1 block text-[11px] text-muted">Add &quot;PTA: Approved&quot; or &quot;PTA: Non-PTA&quot; so the store can show and filter it.</span>
            </label>
          </Card>

          <div className="space-y-6">
            <Card className="space-y-3">
              <h2 className="font-semibold">Visibility</h2>
              <Toggle label="Show in store" name="active" defaultChecked={p?.active ?? true} />
              <Toggle label="Featured on homepage" name="featured" defaultChecked={p?.featured ?? false} />
              <Field label="Badge (optional)" name="badge" defaultValue={p?.badge ?? ""} placeholder="hot, new" />
              <Field label="URL slug" name="slug" defaultValue={p?.slug ?? ""} placeholder="made from the name if blank" />
            </Card>
            <Card>
              <h2 className="mb-1 font-semibold">Photos</h2>
              <p className="mb-2 text-xs text-muted">One image link (https) per line. The first is the main photo. Use official brand images.</p>
              <textarea name="images" rows={4} defaultValue={images} className={`${inputClass} h-auto py-2 font-mono text-xs`} />
            </Card>
          </div>
        </div>

        <Card>
          <h2 className="font-semibold">Variants, prices &amp; stock</h2>
          <p className="mb-3 text-sm text-muted">Leave price empty to hide a variant. Leave stock empty if you don&apos;t count it. &quot;Was&quot; price shows as a discount when higher than price. Fill an empty row to add a variant. Phones with IMEIs: add stock from <b>Stock in</b>, not here. Barcode lets you scan accessories at the counter.</p>
          <div className="-mx-4 overflow-x-auto md:-mx-5">
            <table className="w-full min-w-[1000px] text-sm">
              <thead className="border-y border-line bg-surface">
                <tr>{["Storage", "RAM", "Colour", "Price (Rs.)", "Was (Rs.)", "Stock", "Barcode", "On", isNew ? "" : "Remove"].map((h) => <th key={h} className="px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted first:pl-4 md:first:pl-5">{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((v, i) => (
                  <tr key={v?.id ?? `new${i}`} className={`border-b border-line last:border-0 ${v ? "" : "bg-surface/50"}`}>
                    <td className="px-2 py-2 pl-4 md:pl-5"><input type="hidden" name={`v${i}_id`} value={v?.id ?? ""} /><input name={`v${i}_storage`} defaultValue={v?.storage ?? ""} placeholder={v ? "" : "New: 256GB"} className={inputClass} aria-label={`Variant ${i + 1} storage`} /></td>
                    <td className="px-2 py-2"><input name={`v${i}_ram`} defaultValue={v?.ram ?? ""} placeholder={v ? "" : "8GB"} className={inputClass} aria-label={`Variant ${i + 1} RAM`} /></td>
                    <td className="px-2 py-2"><input name={`v${i}_color`} defaultValue={v?.color ?? ""} className={inputClass} aria-label={`Variant ${i + 1} colour`} /></td>
                    <td className="px-2 py-2"><input name={`v${i}_price`} inputMode="numeric" defaultValue={v?.price ?? ""} className={`${inputClass} ${v && v.price === null ? "border-sale/50 bg-sale/5" : ""}`} aria-label={`Variant ${i + 1} price`} /></td>
                    <td className="px-2 py-2"><input name={`v${i}_old_price`} inputMode="numeric" defaultValue={v?.old_price ?? ""} className={inputClass} aria-label={`Variant ${i + 1} old price`} /></td>
                    <td className="w-24 px-2 py-2"><input name={`v${i}_stock`} inputMode="numeric" defaultValue={v?.stock ?? ""} className={inputClass} aria-label={`Variant ${i + 1} stock`} /></td>
                    <td className="w-36 px-2 py-2"><input name={`v${i}_sku`} defaultValue={v?.sku ?? ""} className={inputClass} aria-label={`Variant ${i + 1} barcode`} /></td>
                    <td className="px-2 py-2 text-center"><input type="checkbox" name={`v${i}_active`} defaultChecked={v?.active ?? true} className="h-4 w-4 accent-[#6d1028]" aria-label={`Variant ${i + 1} active`} /></td>
                    <td className="px-2 py-2 text-center">{v && <input type="checkbox" name={`v${i}_remove`} className="h-4 w-4 accent-[#c8102e]" aria-label={`Remove variant ${i + 1}`} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="flex justify-end"><Submit>Save product</Submit></div>
      </form>

      {!isNew && (
        <form action={deleteProduct} className="mt-10 flex items-center justify-between gap-4 rounded-2xl border border-sale/30 bg-white p-4">
          <input type="hidden" name="id" value={p.id} /><input type="hidden" name="return" value={ret} />
          <p className="text-sm text-muted">Delete this product for good. Past orders keep their details. To take it off sale for now, untick &quot;Show in store&quot; instead.</p>
          <Submit confirm={`Delete ${p.name} for good?`} className="!bg-sale hover:!bg-[#a50d26]">Delete</Submit>
        </form>
      )}
    </>
  );
}
