import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Submit } from "@/components/admin/client";
import { AutoPrint, InvoicePrintButtons } from "@/components/admin/counter";
import { Card, Notices, inputClass } from "@/components/admin/ui";
import { PAY_METHODS, getAdmin, pkTime } from "@/lib/admin";
import { formatPKR } from "@/lib/format";
import { SHOP } from "@/lib/shop";
import { posReturn } from "../../actions";

export const metadata = { title: "Invoice" };

type Item = { id: number; name: string; variant_label: string | null; imei: string | null; price: number; qty: number; returned: number };
type Ret = { id: number; qty: number; refund: number; method: string; note: string | null; created_at: string; sale_item_id: number };

export default async function InvoicePage({ params, searchParams }: PageProps<"/admin/sales/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { db } = await getAdmin();
  const { data: s } = await db.from("sales").select("*, sale_items(id, name, variant_label, imei, price, qty, returned)").eq("id", Number(id)).maybeSingle();
  if (!s) notFound();
  const items = [...(s.sale_items as Item[])].sort((a, b) => a.id - b.id);
  const { data: rets } = await db.from("sale_returns").select("*").in("sale_item_id", items.map((i) => i.id)).order("created_at");
  const returns = (rets ?? []) as Ret[];
  const due = s.total - s.paid;
  const open = items.filter((i) => i.qty > i.returned);
  const back = `/admin/sales/${s.id}`;

  return (
    <>
      {sp.print === "1" && <AutoPrint />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/admin/sales" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft size={16} /> Sales</Link>
        <div className="flex gap-2">
          <InvoicePrintButtons />
          <Link href="/admin/pos" className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark">New sale</Link>
        </div>
      </div>
      <Notices searchParams={searchParams} />

      <article className="invoice mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6 text-sm print:max-w-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="receipt-big text-xl font-bold tracking-tight">{SHOP.name}</p>
            <p className="text-muted">{SHOP.address}</p>
            <p className="text-muted">Phone / WhatsApp {SHOP.phoneDisplay}</p>
          </div>
          <div className="text-right">
            <p className="receipt-hide text-xs font-semibold uppercase tracking-wider text-muted">Invoice</p>
            <p className="receipt-big text-lg font-bold">{s.invoice_no}</p>
            <p className="text-muted">{pkTime(s.created_at)}</p>
          </div>
        </header>
        <p className="py-3"><span className="text-muted">Customer: </span><b>{s.customer_name}</b>{s.phone && <> · {s.phone}</>}</p>
        <table className="w-full">
          <thead className="border-y border-line text-left text-xs uppercase tracking-wide text-muted">
            <tr><th className="py-2">Item</th><th className="py-2 text-center">Qty</th><th className="receipt-hide py-2 text-right">Price</th><th className="py-2 text-right">Amount</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((i) => (
              <tr key={i.id} className="align-top">
                <td className="py-2">
                  <p className="font-medium">{i.name}</p>
                  {i.variant_label && <p className="text-xs text-muted">{i.variant_label}</p>}
                  {i.imei && <p className="font-mono text-xs">IMEI {i.imei}</p>}
                  {i.returned > 0 && <p className="text-xs font-semibold text-sale">Returned: {i.returned}</p>}
                </td>
                <td className="py-2 text-center">{i.qty}</td>
                <td className="receipt-hide py-2 text-right">{formatPKR(i.price)}</td>
                <td className="py-2 text-right">{formatPKR(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-3 max-w-xs space-y-1 border-t border-line pt-3">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatPKR(s.subtotal)}</dd></div>
          {s.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd>-{formatPKR(s.discount)}</dd></div>}
          <div className="receipt-big flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatPKR(s.total)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Paid ({PAY_METHODS[s.method as keyof typeof PAY_METHODS] ?? s.method})</dt><dd>{formatPKR(s.paid)}</dd></div>
          {due > 0 && <div className="flex justify-between font-semibold"><dt>Balance (udhaar)</dt><dd>{formatPKR(due)}</dd></div>}
        </dl>
        {s.note && <p className="mt-3 text-muted">Note: {s.note}</p>}
        <p className="mt-6 border-t border-line pt-3 text-center text-xs text-muted">Thank you for shopping at {SHOP.name}. Please keep this invoice for warranty and returns.</p>
      </article>

      <div className="mx-auto mt-6 max-w-2xl space-y-6 print:hidden">
        {s.customer_id && (
          <p className="text-sm"><Link href={`/admin/khata/customer/${s.customer_id}`} className="font-semibold text-brand">Open {s.customer_name}&apos;s khata →</Link></p>
        )}
        {open.length > 0 && (
          <Card>
            <h2 className="font-semibold">Return an item</h2>
            <p className="mb-3 text-sm text-muted">The item goes back into stock (phones by IMEI). Any udhaar this customer still owes is cleared first; only the rest is paid back.</p>
            <div className="space-y-3">
              {open.map((i) => (
                <form key={i.id} action={posReturn} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-end">
                  <input type="hidden" name="item_id" value={i.id} /><input type="hidden" name="sale_id" value={s.id} /><input type="hidden" name="return" value={back} />
                  <p className="text-sm font-medium sm:self-center">{i.name}{i.imei && <span className="block font-mono text-xs text-muted">{i.imei}</span>}</p>
                  {i.qty - i.returned > 1
                    ? <input name="qty" defaultValue={1} inputMode="numeric" aria-label="Quantity to return" className={`${inputClass} w-16`} />
                    : <input type="hidden" name="qty" value={1} />}
                  <input name="refund" defaultValue={i.price} inputMode="numeric" aria-label="Refund amount" className={`${inputClass} w-28`} />
                  <select name="method" aria-label="Refund how" defaultValue="cash" className={`${inputClass} w-40`}>
                    {Object.entries(PAY_METHODS).map(([k, v]) => <option key={k} value={k}>Refund: {v}</option>)}
                    {s.customer_id && <option value="credit">Keep as credit on khata</option>}
                  </select>
                  <Submit confirm={`Return ${i.name}? It goes back into stock.`} className="!bg-white !text-sale border border-sale/40 hover:!bg-sale/5">Return</Submit>
                </form>
              ))}
            </div>
          </Card>
        )}
        {returns.length > 0 && (
          <Card>
            <h2 className="mb-2 font-semibold">Returns</h2>
            <ul className="divide-y divide-line text-sm">
              {returns.map((r) => (
                <li key={r.id} className="flex justify-between gap-3 py-2">
                  <span>{items.find((i) => i.id === r.sale_item_id)?.name} × {r.qty}<span className="block text-xs text-muted">{pkTime(r.created_at)}</span></span>
                  <span className="text-right">{formatPKR(r.refund)}<span className="block text-xs text-muted">{r.method === "credit" ? "off khata" : PAY_METHODS[r.method as keyof typeof PAY_METHODS] ?? r.method}</span></span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
