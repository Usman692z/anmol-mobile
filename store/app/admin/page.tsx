import Link from "next/link";
import { AlertTriangle, Banknote, BookOpen, Clock, PackageX, Receipt, ScanLine } from "lucide-react";
import { Card, Empty, PageHead, StatusPill, Th } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { formatPKR } from "@/lib/format";

export const metadata = { title: "Dashboard" };

// Pakistan day/month boundaries (UTC+5), as ISO strings for the DB
function pkStart(unit: "day" | "month") {
  const pk = new Date(Date.now() + 5 * 3600e3);
  const d = unit === "day" ? Date.UTC(pk.getUTCFullYear(), pk.getUTCMonth(), pk.getUTCDate()) : Date.UTC(pk.getUTCFullYear(), pk.getUTCMonth(), 1);
  return new Date(d - 5 * 3600e3).toISOString();
}

export default async function Dashboard() {
  const { db } = await getAdmin();
  const [today, month, pending, recent, lowStock, unpriced, counter, udhaar] = await Promise.all([
    db.from("orders").select("total, status").gte("created_at", pkStart("day")),
    db.from("orders").select("total, status").gte("created_at", pkStart("month")),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("orders").select("id, order_number, customer_name, city, total, status, created_at").order("created_at", { ascending: false }).limit(8),
    db.from("product_variants").select("id, stock, storage, ram, color, products!inner(id, name, active)").not("stock", "is", null).lte("stock", 2).eq("active", true).eq("products.active", true).order("stock").limit(10),
    db.from("product_variants").select("id", { count: "exact", head: true }).is("price", null).eq("active", true),
    db.from("sales").select("total").gte("created_at", pkStart("day")),
    db.from("customer_balances").select("balance").gt("balance", 0),
  ]);

  const live = (rows: { total: number; status: string }[] | null) => (rows ?? []).filter((o) => o.status !== "cancelled");
  const stats = [
    { label: "Counter sales today", value: formatPKR((counter.data ?? []).reduce((s, r) => s + r.total, 0)), Icon: ScanLine, href: "/admin/sales", hint: `${counter.data?.length ?? 0} invoices` },
    { label: "Online orders today", value: String(live(today.data).length), Icon: Receipt },
    { label: "Udhaar to collect", value: formatPKR((udhaar.data ?? []).reduce((s, r) => s + Number(r.balance), 0)), Icon: BookOpen, href: "/admin/khata" },
    { label: "Online sales this month", value: formatPKR(live(month.data).reduce((s, o) => s + o.total, 0)), Icon: Banknote, hint: "excludes cancelled" },
    { label: "Waiting to confirm", value: String(pending.count ?? 0), Icon: Clock, href: "/admin/orders?status=pending" },
    { label: "Variants without a price", value: String(unpriced.count ?? 0), Icon: PackageX, href: "/admin/products?filter=unpriced", hint: "hidden from the store" },
  ];

  return (
    <>
      <PageHead title="Dashboard" sub="Today at a glance. Numbers come straight from your orders." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map(({ label, value, Icon, href, hint }) => {
          const body = (
            <Card className={`h-full ${href ? "transition-colors hover:border-brand" : ""}`}>
              <Icon size={20} strokeWidth={1.75} className="text-brand" aria-hidden />
              <p className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">{value}</p>
              <p className="mt-0.5 text-sm text-muted">{label}</p>
              {hint && <p className="text-[11px] text-muted">{hint}</p>}
            </Card>
          );
          return href ? <Link key={label} href={href}>{body}</Link> : <div key={label}>{body}</div>;
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Latest orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-brand">All orders</Link>
          </div>
          {recent.data?.length ? (
            <div className="-mx-4 overflow-x-auto md:-mx-5">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="border-y border-line bg-surface"><tr><Th>Order</Th><Th>Customer</Th><Th>Total</Th><Th>Status</Th></tr></thead>
                <tbody>
                  {recent.data.map((o) => (
                    <tr key={o.id} className="border-b border-line last:border-0 hover:bg-surface">
                      <td className="px-3 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:text-brand">{o.order_number}</Link>
                        <p className="text-xs text-muted">{new Date(o.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}</p></td>
                      <td className="px-3 py-2.5">{o.customer_name}<p className="text-xs text-muted">{o.city}</p></td>
                      <td className="px-3 py-2.5 font-semibold">{formatPKR(o.total)}</td>
                      <td className="px-3 py-2.5"><StatusPill status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>No orders yet. They appear here as soon as a customer checks out.</Empty>}
        </Card>

        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><AlertTriangle size={18} className="text-gold" aria-hidden /> Low stock</h2>
          {lowStock.data?.length ? (
            <ul className="divide-y divide-line text-sm">
              {lowStock.data.map((v) => {
                const p = v.products as unknown as { id: number; name: string };
                return (
                  <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                    <Link href={`/admin/products/${p.id}`} className="min-w-0 hover:text-brand">
                      <span className="line-clamp-1 font-medium">{p.name}</span>
                      <span className="text-xs text-muted">{[v.storage, v.ram, v.color].filter(Boolean).join(" · ") || "Default"}</span>
                    </Link>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${v.stock === 0 ? "bg-sale/10 text-sale" : "bg-gold-soft"}`}>{v.stock === 0 ? "Sold out" : `${v.stock} left`}</span>
                  </li>
                );
              })}
            </ul>
          ) : <Empty>Nothing running low. Variants with 2 or fewer in stock show here.</Empty>}
        </Card>
      </div>
    </>
  );
}
