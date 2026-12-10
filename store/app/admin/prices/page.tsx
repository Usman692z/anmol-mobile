import Link from "next/link";
import { Card, Empty, Notices, PageHead, inputClass } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { getAdmin } from "@/lib/admin";
import { savePrices } from "../actions";

export const metadata = { title: "Prices" };

type Row = { id: number; storage: string | null; ram: string | null; color: string | null; price: number | null; old_price: number | null; sale_ends: string | null; products: { id: number; name: string } };

export default async function PricesPage({ searchParams }: PageProps<"/admin/prices">) {
  const { db } = await getAdmin();
  const { data } = await db.from("product_variants")
    .select("id, storage, ram, color, price, old_price, sale_ends, products!inner(id, name)")
    .eq("active", true).order("product_id").order("sort").limit(1000);
  const rows = (data ?? []) as unknown as Row[];
  const unpriced = rows.filter((r) => r.price === null).length;

  return (
    <>
      <PageHead title="Prices" sub={`Type prices and press Save. A variant with no price stays hidden from the store. For a sale, put the sale price in Price and the normal price in Was; after the end date the normal price comes back by itself. ${unpriced} of ${rows.length} not priced yet.`} />
      <Notices searchParams={searchParams} />

      {rows.length ? (
        <form action={savePrices}>
          <input type="hidden" name="return" value="/admin/prices" />
          <Card className="!p-0">
            {/* desktop: column heads. Phone: each row shows its own small labels */}
            <div className="hidden grid-cols-[1fr_10rem_10rem_11rem] gap-3 border-b border-line bg-surface px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted md:grid">
              <span>Product</span><span>Price (Rs)</span><span>Was (Rs, optional)</span><span>Sale ends (optional)</span>
            </div>
            <div className="divide-y divide-line">
              {rows.map((r, i) => {
                const name = `${r.products.name} ${[r.storage, r.ram, r.color].filter(Boolean).join(" ")}`;
                return (
                  <div key={r.id} className="grid grid-cols-3 gap-x-2 gap-y-2 px-4 py-3 md:grid-cols-[1fr_10rem_10rem_11rem] md:items-center md:gap-3">
                    <div className="col-span-3 md:col-span-1">
                      {(i === 0 || rows[i - 1].products.id !== r.products.id) && (
                        <Link href={`/admin/products/${r.products.id}`} className="font-medium hover:text-brand">{r.products.name}</Link>
                      )}
                      <span className="block text-sm text-muted">{[r.storage, r.ram, r.color].filter(Boolean).join(" · ") || "Standard"}</span>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name={`was_${r.id}`} value={`${r.price ?? ""}|${r.old_price ?? ""}|${r.sale_ends ?? ""}`} />
                    </div>
                    <label className="text-[11px] text-muted md:text-[0px]">Price
                      <input name={`p_${r.id}`} defaultValue={r.price ?? ""} inputMode="numeric" placeholder="—" aria-label={`Price, ${name}`} className={`${inputClass} mt-1 md:mt-0`} />
                    </label>
                    <label className="text-[11px] text-muted md:text-[0px]">Was
                      <input name={`o_${r.id}`} defaultValue={r.old_price ?? ""} inputMode="numeric" placeholder="—" aria-label={`Old price, ${name}`} className={`${inputClass} mt-1 md:mt-0`} />
                    </label>
                    <label className="text-[11px] text-muted md:text-[0px]">Sale ends
                      <input type="date" name={`e_${r.id}`} defaultValue={r.sale_ends ?? ""} aria-label={`Sale end date, ${name}`} className={`${inputClass} mt-1 px-1.5 text-xs md:mt-0 md:px-3 md:text-sm`} />
                    </label>
                  </div>
                );
              })}
            </div>
          </Card>
          <div className="sticky bottom-20 mt-4 flex justify-end md:bottom-4"><Submit className="shadow-lg">Save prices</Submit></div>
        </form>
      ) : <Empty>No products yet. Add them from Products.</Empty>}
    </>
  );
}
