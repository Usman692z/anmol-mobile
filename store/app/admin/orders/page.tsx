import Link from "next/link";
import Form from "next/form";
import { Search } from "lucide-react";
import { Card, Empty, PageHead, StatusPill, Th, inputClass } from "@/components/admin/ui";
import { STATUS_LABEL, getAdmin } from "@/lib/admin";
import { formatPKR } from "@/lib/format";

export const metadata = { title: "Orders" };
const TABS = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled"];
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  const sp = await searchParams;
  const status = TABS.includes(one(sp.status)) ? one(sp.status) : "all";
  const q = one(sp.q).trim();
  const { db } = await getAdmin();

  let query = db.from("orders").select("id, order_number, customer_name, phone, city, total, status, payment_method, created_at")
    .order("created_at", { ascending: false }).limit(100);
  if (status !== "all") query = query.eq("status", status);
  if (q) {
    const safe = q.replace(/[^\w\s-]/g, ""); // PostgREST filter syntax: keep it to plain text
    const digits = safe.replace(/\D/g, "");
    query = query.or([`order_number.ilike.%${safe}%`, `customer_name.ilike.%${safe}%`, digits && `phone.ilike.%${digits.slice(-7)}%`].filter(Boolean).join(","));
  }
  const { data: orders } = await query;

  return (
    <>
      <PageHead title="Orders" sub="Newest first. Open an order to confirm, ship or cancel it." />
      <Card>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <nav className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto" aria-label="Filter by status">
            {TABS.map((t) => (
              <Link key={t} href={t === "all" ? "/admin/orders" : `/admin/orders?status=${t}`} aria-current={t === status ? "page" : undefined}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${t === status ? "bg-ink text-white" : "text-muted hover:bg-surface"}`}>
                {t === "all" ? "All" : STATUS_LABEL[t]}
              </Link>
            ))}
          </nav>
          <Form action="/admin/orders" className="relative md:w-72">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input name="q" defaultValue={q} placeholder="Order no., name or phone" aria-label="Search orders" className={`${inputClass} pl-9`} />
          </Form>
        </div>

        <div className="-mx-4 mt-4 overflow-x-auto md:-mx-5">
          {orders?.length ? (
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-y border-line bg-surface"><tr><Th>Order</Th><Th>Customer</Th><Th>City</Th><Th>Payment</Th><Th>Total</Th><Th>Status</Th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0 hover:bg-surface">
                    <td className="px-3 py-3"><Link href={`/admin/orders/${o.id}`} className="font-semibold text-ink hover:text-brand">{o.order_number}</Link>
                      <p className="text-xs text-muted">{new Date(o.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}</p></td>
                    <td className="px-3 py-3">{o.customer_name}<p className="text-xs text-muted">{o.phone}</p></td>
                    <td className="px-3 py-3">{o.city}</td>
                    <td className="px-3 py-3 uppercase text-muted">{o.payment_method}</td>
                    <td className="px-3 py-3 font-semibold">{formatPKR(o.total)}</td>
                    <td className="px-3 py-3"><StatusPill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="px-4 md:px-5"><Empty>{q || status !== "all" ? "No orders match." : "No orders yet."}</Empty></div>}
        </div>
      </Card>
    </>
  );
}
