import Link from "next/link";
import { Submit } from "@/components/admin/client";
import { Card, Empty, Field, Notices, PageHead, Th, inputClass } from "@/components/admin/ui";
import { getAdmin, normalizePhone } from "@/lib/admin";
import { formatPKR } from "@/lib/format";
import { saveCustomer } from "../actions";

export const metadata = { title: "Customers" };

type Row = {
  id: number; name: string; phone: string; city: string | null; created_at: string;
  orders: { total: number; status: string; created_at: string }[];
  sales: { total: number; created_at: string }[];
};

export default async function Customers({ searchParams }: PageProps<"/admin/customers">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()*]/g, "") : "";
  const { db } = await getAdmin();
  // one customer per phone number: created at checkout, at the counter, or added here
  let query = db.from("customers").select("id, name, phone, city, created_at, orders(total, status, created_at), sales(total, created_at)").order("created_at", { ascending: false }).limit(500);
  if (q) {
    const p = normalizePhone(q);
    query = p ? query.eq("phone", p) : query.or(`name.ilike.%${q}%,phone.ilike.%${q.replace(/\D/g, "") || q}%,city.ilike.%${q}%`);
  }
  const { data } = await query;
  const { data: bal } = await db.from("customer_balances").select("id, balance").neq("balance", 0);
  const owed = new Map((bal ?? []).map((b) => [b.id, Number(b.balance)]));
  const rows = ((data ?? []) as Row[]).map((c) => {
    const online = c.orders.filter((o) => o.status !== "cancelled");
    return {
      ...c, count: online.length + c.sales.length,
      spent: online.filter((o) => o.status === "delivered").reduce((s, o) => s + o.total, 0) + c.sales.reduce((s, x) => s + x.total, 0),
      last: [...c.orders, ...c.sales].map((o) => o.created_at).sort().at(-1),
      balance: owed.get(c.id) ?? 0,
    };
  });

  return (
    <>
      <PageHead title="Customers" sub="One record per mobile number. Shop sales and online orders both add up here. “Spent” = counter sales + delivered online orders." />
      <Notices searchParams={searchParams} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <form action="/admin/customers" className="mb-3 flex gap-2">
            <input name="q" defaultValue={q} placeholder="Search name, phone or city" aria-label="Search customers" className={inputClass} />
            <button className="inline-flex h-10 shrink-0 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink">Search</button>
          </form>
          <div className="-mx-4 overflow-x-auto md:-mx-5">
            {rows.length ? (
              <table className="w-full min-w-[620px] text-sm">
                <thead className="border-y border-line bg-surface"><tr><Th>Customer</Th><Th>City</Th><Th>Purchases</Th><Th>Spent</Th><Th>Udhaar</Th><Th>Last</Th></tr></thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id} className="border-b border-line last:border-0 hover:bg-surface">
                      <td className="px-3 py-3"><Link href={`/admin/khata/customer/${c.id}`} className="font-semibold hover:text-brand">{c.name}</Link>
                        <a href={`tel:${c.phone}`} className="block text-xs text-brand">{c.phone}</a></td>
                      <td className="px-3 py-3">{c.city ?? "—"}</td>
                      <td className="px-3 py-3">{c.count}</td>
                      <td className="px-3 py-3 font-semibold">{formatPKR(c.spent)}</td>
                      <td className={`px-3 py-3 ${c.balance > 0 ? "font-semibold text-[#7a5a1f]" : "text-muted"}`}>{c.balance > 0 ? formatPKR(c.balance) : c.balance < 0 ? `${formatPKR(-c.balance)} credit` : "—"}</td>
                      <td className="px-3 py-3 text-muted">{c.last ? new Date(c.last).toLocaleDateString("en-PK", { dateStyle: "medium", timeZone: "Asia/Karachi" }) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="px-4 md:px-5"><Empty>{q ? "No customer matches that." : "No customers yet."}</Empty></div>}
          </div>
        </Card>
        <Card className="h-fit">
          <h2 className="mb-1 font-semibold">Add customer</h2>
          <p className="mb-3 text-xs text-muted">Saved by mobile number. You don&apos;t need this for sales: the counter saves new numbers by itself.</p>
          <form action={saveCustomer} className="space-y-3">
            <input type="hidden" name="return" value="/admin/customers" />
            <Field label="Name" name="name" required />
            <Field label="Mobile" name="phone" inputMode="tel" placeholder="03XXXXXXXXX" required />
            <Field label="City" name="city" />
            <Field label="Email (optional)" name="email" type="email" />
            <Submit className="w-full">Save customer</Submit>
          </form>
        </Card>
      </div>
    </>
  );
}
