import Link from "next/link";
import { Card, Empty, PageHead, Th } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { formatPKR } from "@/lib/format";

export const metadata = { title: "Customers" };

type Row = { id: number; name: string; phone: string; city: string | null; created_at: string; orders: { total: number; status: string; created_at: string }[] };

export default async function Customers() {
  const { db } = await getAdmin();
  // customers are created by checkout (one per phone number)
  const { data } = await db.from("customers").select("id, name, phone, city, created_at, orders(total, status, created_at)").order("created_at", { ascending: false }).limit(500);
  const rows = ((data ?? []) as Row[]).map((c) => {
    const live = c.orders.filter((o) => o.status !== "cancelled");
    return { ...c, count: live.length, spent: live.filter((o) => o.status === "delivered").reduce((s, o) => s + o.total, 0),
      last: c.orders.map((o) => o.created_at).sort().at(-1) };
  });

  return (
    <>
      <PageHead title="Customers" sub="Everyone who has ordered, newest first. “Spent” counts delivered orders only." />
      <Card>
        <div className="-mx-4 overflow-x-auto md:-mx-5">
          {rows.length ? (
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-y border-line bg-surface"><tr><Th>Customer</Th><Th>City</Th><Th>Orders</Th><Th>Spent</Th><Th>Last order</Th></tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-0 hover:bg-surface">
                    <td className="px-3 py-3"><p className="font-semibold">{c.name}</p>
                      <Link href={`/admin/orders?q=${encodeURIComponent(c.phone)}`} className="text-xs text-brand">{c.phone}</Link></td>
                    <td className="px-3 py-3">{c.city ?? "—"}</td>
                    <td className="px-3 py-3">{c.count}</td>
                    <td className="px-3 py-3 font-semibold">{formatPKR(c.spent)}</td>
                    <td className="px-3 py-3 text-muted">{c.last ? new Date(c.last).toLocaleDateString("en-PK", { dateStyle: "medium", timeZone: "Asia/Karachi" }) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="px-4 md:px-5"><Empty>No customers yet. They&apos;re added automatically at checkout.</Empty></div>}
        </div>
      </Card>
    </>
  );
}
