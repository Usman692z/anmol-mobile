import Link from "next/link";
import { Card, Empty, Notices, PageHead, Th, inputClass } from "@/components/admin/ui";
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b border-line bg-surface"><tr><Th>Product</Th><Th className="w-40">Price (Rs)</Th><Th className="w-40">Was (Rs, optional)</Th><Th className="w-44">Sale ends (optional)</Th></tr></thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r, i) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2">
                        {(i === 0 || rows[i - 1].products.id !== r.products.id) && (
                          <Link href={`/admin/products/${r.products.id}`} className="font-medium hover:text-brand">{r.products.name}</Link>
                        )}
                        <span className="block text-muted">{[r.storage, r.ram, r.color].filter(Boolean).join(" · ") || "Standard"}</span>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name={`was_${r.id}`} value={`${r.price ?? ""}|${r.old_price ?? ""}|${r.sale_ends ?? ""}`} />
                      </td>
                      <td className="px-3 py-2"><input name={`p_${r.id}`} defaultValue={r.price ?? ""} inputMode="numeric" placeholder="—" aria-label={`Price, ${r.products.name} ${r.storage ?? ""}`} className={inputClass} /></td>
                      <td className="px-3 py-2"><input name={`o_${r.id}`} defaultValue={r.old_price ?? ""} inputMode="numeric" placeholder="—" aria-label={`Old price, ${r.products.name} ${r.storage ?? ""}`} className={inputClass} /></td>
                      <td className="px-3 py-2"><input type="date" name={`e_${r.id}`} defaultValue={r.sale_ends ?? ""} aria-label={`Sale end date, ${r.products.name} ${r.storage ?? ""}`} className={inputClass} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="sticky bottom-4 mt-4 flex justify-end"><Submit className="shadow-lg">Save prices</Submit></div>
        </form>
      ) : <Empty>No products yet. Add them from Products.</Empty>}
    </>
  );
}
