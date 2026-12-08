import Link from "next/link";
import { Submit } from "@/components/admin/client";
import { Card, Empty, Field, Notices, PageHead, Th } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { formatPKR } from "@/lib/format";
import { saveSupplier } from "../actions";

export const metadata = { title: "Khata" };

type Bal = { id: number; name: string; phone: string | null; balance: number; last_at: string | null };

export default async function KhataPage({ searchParams }: PageProps<"/admin/khata">) {
  const sp = await searchParams;
  const tab = sp.tab === "suppliers" ? "suppliers" : "customers";
  const { db } = await getAdmin();
  const { data } = await db.from(tab === "customers" ? "customer_balances" : "supplier_balances").select("*").order("balance", { ascending: false });
  const all = (data ?? []) as Bal[];
  const rows = tab === "customers" ? all.filter((r) => r.balance !== 0 || sp.all) : all;
  const total = all.reduce((s, r) => s + Math.max(0, r.balance), 0);
  const kind = tab === "customers" ? "customer" : "supplier";

  return (
    <>
      <PageHead title="Khata" sub="Udhaar: what customers owe the shop, and what the shop owes its suppliers." />
      <Notices searchParams={searchParams} />
      <div className="mb-4 flex gap-1">
        {(["customers", "suppliers"] as const).map((t) => (
          <Link key={t} href={`/admin/khata?tab=${t}`} aria-current={t === tab ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-medium ${t === tab ? "bg-ink text-white" : "text-muted hover:bg-white"}`}>
            {t === "customers" ? "Customers (lena)" : "Suppliers (dena)"}
          </Link>
        ))}
      </div>
      <Card className="mb-4"><p className="text-2xl font-bold">{formatPKR(total)}</p>
        <p className="text-sm text-muted">{tab === "customers" ? "to collect from customers" : "to pay to suppliers"}</p></Card>

      {rows.length ? (
        <Card className="!p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-surface"><tr><Th>Name</Th><Th>Phone</Th><Th className="text-right">Balance</Th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-surface/60">
                  <td className="px-3 py-2.5"><Link href={`/admin/khata/${kind}/${r.id}`} className="font-semibold text-brand">{r.name}</Link></td>
                  <td className="px-3 py-2.5 text-muted">{r.phone ?? "—"}</td>
                  <td className={`px-3 py-2.5 text-right font-semibold ${r.balance > 0 ? "" : "text-muted"}`}>
                    {r.balance < 0 ? `${formatPKR(-r.balance)} advance` : formatPKR(r.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : <Empty>{tab === "customers" ? "No customer has udhaar right now." : "No suppliers yet. Add one below or while adding stock."}</Empty>}
      {tab === "customers" && !sp.all && <p className="mt-3 text-sm"><Link href="/admin/khata?tab=customers&all=1" className="text-brand">Show settled customers too</Link></p>}

      {tab === "suppliers" && (
        <Card className="mt-6">
          <h2 className="mb-3 font-semibold">Add a supplier</h2>
          <form action={saveSupplier} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <input type="hidden" name="return" value="/admin/khata?tab=suppliers" />
            <Field label="Name" name="name" required />
            <Field label="Phone" name="phone" />
            <Submit>Add</Submit>
          </form>
        </Card>
      )}
    </>
  );
}
