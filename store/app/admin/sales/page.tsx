import Link from "next/link";
import { Card, DayNav, Empty, PageHead, Th, inputClass } from "@/components/admin/ui";
import { PAY_METHODS, getAdmin, isDay, pkDayRange, pkTime, pkToday } from "@/lib/admin";
import { formatPKR } from "@/lib/format";

export const metadata = { title: "Sales & invoices" };

type Sale = { id: number; invoice_no: string; customer_name: string; phone: string | null; total: number; paid: number; method: keyof typeof PAY_METHODS; created_at: string };

export default async function SalesPage({ searchParams }: PageProps<"/admin/sales">) {
  const sp = await searchParams;
  const today = pkToday();
  const day = isDay(sp.date) ? sp.date : today;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()*]/g, "") : "";
  const { db } = await getAdmin();

  let query = db.from("sales").select("id, invoice_no, customer_name, phone, total, paid, method, created_at").order("created_at", { ascending: false });
  if (q) {
    // invoice number, phone, or an IMEI sold on the invoice
    const { data: byImei } = await db.from("sale_items").select("sale_id").eq("imei", q.toUpperCase());
    const ids = (byImei ?? []).map((r) => r.sale_id);
    query = query.or([`invoice_no.ilike.%${q}%`, `phone.ilike.%${q}%`, `customer_name.ilike.%${q}%`, ...(ids.length ? [`id.in.(${ids.join(",")})`] : [])].join(",")).limit(100);
  } else {
    const { start, end } = pkDayRange(day);
    query = query.gte("created_at", start).lt("created_at", end);
  }
  const { data } = await query;
  const sales = (data ?? []) as Sale[];
  const sum = (f: (s: Sale) => number) => sales.reduce((t, s) => t + f(s), 0);

  return (
    <>
      <PageHead title="Sales & invoices" sub="Counter sales. Open an invoice to reprint it or take a return.">
        <Link href="/admin/pos" className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark">New sale</Link>
      </PageHead>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {!q ? <DayNav day={day} base="/admin/sales" today={today} /> : <Link href="/admin/sales" className="text-sm font-semibold text-brand">← Back to today</Link>}
        <form action="/admin/sales" className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Invoice, phone, name or IMEI" aria-label="Search sales" className={`${inputClass} w-64`} />
          <button className="inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink">Search</button>
        </form>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Invoices", String(sales.length)], ["Sales", formatPKR(sum((s) => s.total))], ["Received", formatPKR(sum((s) => s.paid))], ["Udhaar", formatPKR(sum((s) => s.total - s.paid))]].map(([k, v]) => (
          <Card key={k}><p className="text-xl font-bold">{v}</p><p className="text-sm text-muted">{k}{q ? "" : day === today ? " today" : ""}</p></Card>
        ))}
      </div>
      {sales.length ? (
        <Card className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-line bg-surface"><tr><Th>Invoice</Th><Th>Time</Th><Th>Customer</Th><Th>Payment</Th><Th className="text-right">Total</Th><Th className="text-right">Udhaar</Th></tr></thead>
              <tbody className="divide-y divide-line">
                {sales.map((s) => (
                  <tr key={s.id} className="hover:bg-surface/60">
                    <td className="px-3 py-2.5"><Link href={`/admin/sales/${s.id}`} className="font-semibold text-brand">{s.invoice_no}</Link></td>
                    <td className="px-3 py-2.5 text-muted">{pkTime(s.created_at)}</td>
                    <td className="px-3 py-2.5">{s.customer_name}{s.phone && <span className="block text-xs text-muted">{s.phone}</span>}</td>
                    <td className="px-3 py-2.5">{PAY_METHODS[s.method] ?? s.method}</td>
                    <td className="px-3 py-2.5 text-right font-semibold">{formatPKR(s.total)}</td>
                    <td className="px-3 py-2.5 text-right">{s.total > s.paid ? <span className="text-[#7a5a1f]">{formatPKR(s.total - s.paid)}</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : <Empty>{q ? "No sale matches that." : "No counter sales on this day."}</Empty>}
    </>
  );
}
