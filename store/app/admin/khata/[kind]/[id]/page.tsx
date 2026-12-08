import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Phone } from "lucide-react";
import { Submit } from "@/components/admin/client";
import { Card, Empty, Field, Notices, Select, Th } from "@/components/admin/ui";
import { PAY_METHODS, getAdmin, pkTime } from "@/lib/admin";
import { formatPKR } from "@/lib/format";
import { ledgerEntry, saveCustomer, saveSupplier } from "../../../actions";

export const metadata = { title: "Khata" };

type Entry = { id: number; kind: string; due: number; cash: number; method: string; note: string | null; created_at: string; sale_id: number | null; purchase_id: number | null; sales: { invoice_no: string } | null };
const KIND: Record<string, string> = { sale: "Sale", return: "Return", purchase: "Purchase", payment: "Payment", opening: "Opening balance" };

export default async function PartyPage({ params, searchParams }: PageProps<"/admin/khata/[kind]/[id]">) {
  const { kind, id } = await params;
  if (kind !== "customer" && kind !== "supplier") notFound();
  const { db } = await getAdmin();
  const col = kind === "customer" ? "customer_id" : "supplier_id";
  const [{ data: party }, { data }] = await Promise.all([
    db.from(kind === "customer" ? "customers" : "suppliers").select("*").eq("id", Number(id)).maybeSingle(),
    db.from("ledger").select("id, kind, due, cash, method, note, created_at, sale_id, purchase_id, sales(invoice_no)").eq(col, Number(id)).order("created_at").order("id"),
  ]);
  if (!party) notFound();
  // ponytail: O(n²) running balance; fine for a few hundred entries per party
  const raw = (data ?? []) as unknown as Entry[];
  const entries = raw.map((e, i) => ({ ...e, balance: raw.slice(0, i + 1).reduce((s, x) => s + x.due, 0) }));
  const running = entries.at(-1)?.balance ?? 0;
  const back = `/admin/khata/${kind}/${id}`;
  const isCustomer = kind === "customer";

  return (
    <>
      <Link href={`/admin/khata?tab=${isCustomer ? "customers" : "suppliers"}`} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink print:hidden"><ChevronLeft size={16} /> Khata</Link>
      <Notices searchParams={searchParams} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{party.name}</h1>
          {party.phone && <a href={`tel:${party.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-brand"><Phone size={14} aria-hidden /> {party.phone}</a>}
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold">{formatPKR(Math.abs(running))}</p>
          <p className="text-sm text-muted">{running === 0 ? "settled" : running > 0 ? (isCustomer ? "owes the shop" : "shop owes them") : (isCustomer ? "advance with the shop" : "paid in advance")}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="!p-0 lg:col-span-2">
          {entries.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-b border-line bg-surface"><tr><Th>Date</Th><Th>Detail</Th><Th className="text-right">{isCustomer ? "Udhaar +/−" : "Owed +/−"}</Th><Th className="text-right">Balance</Th></tr></thead>
                <tbody className="divide-y divide-line">
                  {entries.map((e) => (
                    <tr key={e.id}>
                      <td className="px-3 py-2.5 text-muted">{pkTime(e.created_at)}</td>
                      <td className="px-3 py-2.5">
                        {KIND[e.kind] ?? e.kind}{" "}
                        {e.sale_id && e.sales && <Link href={`/admin/sales/${e.sale_id}`} className="text-brand">{e.sales.invoice_no}</Link>}
                        {e.purchase_id && <span className="text-muted">#{e.purchase_id}</span>}
                        {e.cash !== 0 && <span className="block text-xs text-muted">{e.cash > 0 ? "Received" : "Paid out"} {formatPKR(Math.abs(e.cash))} · {PAY_METHODS[e.method as keyof typeof PAY_METHODS] ?? e.method}</span>}
                        {e.note && <span className="block text-xs text-muted">{e.note}</span>}
                      </td>
                      <td className={`px-3 py-2.5 text-right ${e.due > 0 ? "font-semibold" : e.due < 0 ? "text-success" : "text-muted"}`}>{e.due === 0 ? "—" : `${e.due > 0 ? "+" : "−"}${formatPKR(Math.abs(e.due))}`}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{formatPKR(e.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="p-4"><Empty>No entries yet.</Empty></div>}
        </Card>

        <div className="space-y-6 print:hidden">
          <Card>
            <h2 className="mb-3 font-semibold">{isCustomer ? "Receive payment" : "Pay supplier"}</h2>
            <form action={ledgerEntry} className="space-y-3">
              <input type="hidden" name="kind" value="payment" /><input type="hidden" name={col} value={party.id} /><input type="hidden" name="return" value={back} />
              <Field label="Amount (Rs.)" name="amount" inputMode="numeric" required />
              <Select label="How" name="method" defaultValue="cash">{Object.entries(PAY_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
              <Field label="Note" name="note" />
              <Submit className="w-full">{isCustomer ? "Save payment received" : "Save payment made"}</Submit>
            </form>
          </Card>
          <Card>
            <h2 className="mb-1 font-semibold">Old balance</h2>
            <p className="mb-3 text-xs text-muted">Udhaar from before this system (from the old register). Adds to the balance.</p>
            <form action={ledgerEntry} className="space-y-3">
              <input type="hidden" name="kind" value="opening" /><input type="hidden" name={col} value={party.id} /><input type="hidden" name="return" value={back} />
              <Field label="Amount (Rs.)" name="amount" inputMode="numeric" required />
              <Field label="Note" name="note" placeholder="e.g. from register page 12" />
              <Submit className="w-full !bg-ink">Add old balance</Submit>
            </form>
          </Card>
          {isCustomer ? (
            <Card>
              <h2 className="mb-3 font-semibold">Customer details</h2>
              <form action={saveCustomer} className="space-y-3">
                <input type="hidden" name="id" value={party.id} /><input type="hidden" name="return" value={back} />
                <Field label="Name" name="name" defaultValue={party.name} required />
                <Field label="Mobile" name="phone" inputMode="tel" defaultValue={party.phone ?? ""} required />
                <Field label="City" name="city" defaultValue={party.city ?? ""} />
                <Field label="Email" name="email" type="email" defaultValue={party.email ?? ""} />
                <Submit className="w-full">Save</Submit>
              </form>
            </Card>
          ) : (
            <Card>
              <h2 className="mb-3 font-semibold">Supplier details</h2>
              <form action={saveSupplier} className="space-y-3">
                <input type="hidden" name="id" value={party.id} /><input type="hidden" name="return" value={back} />
                <Field label="Name" name="name" defaultValue={party.name} required />
                <Field label="Phone" name="phone" defaultValue={party.phone ?? ""} />
                <Field label="Note" name="note" defaultValue={party.note ?? ""} />
                <Submit className="w-full">Save</Submit>
              </form>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
