import Link from "next/link";
import { Submit } from "@/components/admin/client";
import { Card, DayNav, Empty, Field, Notices, PageHead, Select, Th } from "@/components/admin/ui";
import { PAY_METHODS, getAdmin, isDay, pkDayRange, pkTime, pkToday } from "@/lib/admin";
import { formatPKR } from "@/lib/format";
import { ledgerEntry } from "../actions";

export const metadata = { title: "Cash book" };

type Entry = {
  id: number; kind: string; cash: number; method: keyof typeof PAY_METHODS; note: string | null; created_at: string; sale_id: number | null;
  customer_id: number | null; supplier_id: number | null;
  customers: { name: string } | null; suppliers: { name: string } | null; sales: { invoice_no: string } | null;
};
const KIND: Record<string, string> = { sale: "Sale", return: "Refund", purchase: "Stock purchase", payment: "Khata payment", expense: "Expense", cash_in: "Cash in", opening: "Opening" };

export default async function CashBook({ searchParams }: PageProps<"/admin/cashbook">) {
  const sp = await searchParams;
  const today = pkToday();
  const day = isDay(sp.date) ? sp.date : today;
  const { start, end } = pkDayRange(day);
  const { db } = await getAdmin();
  const [{ data: opening }, { data }] = await Promise.all([
    db.rpc("cash_before", { p_at: start }),
    db.from("ledger").select("id, kind, cash, method, note, created_at, sale_id, customer_id, supplier_id, customers(name), suppliers(name), sales(invoice_no)")
      .neq("cash", 0).gte("created_at", start).lt("created_at", end).order("created_at"),
  ]);
  const entries = (data ?? []) as unknown as Entry[];
  const byMethod = Object.keys(PAY_METHODS).map((m) => {
    const rows = entries.filter((e) => e.method === m);
    return { m: m as keyof typeof PAY_METHODS, in: rows.reduce((s, e) => s + Math.max(0, e.cash), 0), out: rows.reduce((s, e) => s + Math.max(0, -e.cash), 0) };
  }).filter((r) => r.in || r.out || r.m === "cash");
  const cash = byMethod.find((r) => r.m === "cash")!;
  const open = Number(opening ?? 0);
  const back = `/admin/cashbook${day === today ? "" : `?date=${day}`}`;

  return (
    <>
      <PageHead title="Cash book" sub="Every rupee in and out for the day. Closing cash should match the drawer." />
      <Notices searchParams={searchParams} />
      <div className="mb-4"><DayNav day={day} base="/admin/cashbook" today={today} /></div>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card><p className="text-xl font-bold">{formatPKR(open)}</p><p className="text-sm text-muted">Opening cash</p></Card>
        <Card><p className="text-xl font-bold text-success">{formatPKR(cash.in)}</p><p className="text-sm text-muted">Cash in</p></Card>
        <Card><p className="text-xl font-bold text-sale">{formatPKR(cash.out)}</p><p className="text-sm text-muted">Cash out</p></Card>
        <Card className="border-ink"><p className="text-xl font-bold">{formatPKR(open + cash.in - cash.out)}</p><p className="text-sm text-muted">Closing cash (drawer)</p></Card>
      </div>
      {byMethod.length > 1 && (
        <p className="mb-4 text-sm text-muted">Other: {byMethod.filter((r) => r.m !== "cash").map((r) => `${PAY_METHODS[r.m]} in ${formatPKR(r.in)}${r.out ? `, out ${formatPKR(r.out)}` : ""}`).join(" · ")}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="!p-0 lg:col-span-2">
          {entries.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-b border-line bg-surface"><tr><Th>Time</Th><Th>Detail</Th><Th>Via</Th><Th className="text-right">In</Th><Th className="text-right">Out</Th></tr></thead>
                <tbody className="divide-y divide-line">
                  {entries.map((e) => {
                    const party = e.customers?.name ?? e.suppliers?.name;
                    const partyHref = e.customer_id ? `/admin/khata/customer/${e.customer_id}` : e.supplier_id ? `/admin/khata/supplier/${e.supplier_id}` : null;
                    return (
                      <tr key={e.id}>
                        <td className="px-3 py-2.5 text-muted">{pkTime(e.created_at).split(", ").pop()}</td>
                        <td className="px-3 py-2.5">
                          {KIND[e.kind] ?? e.kind}{" "}
                          {e.sale_id && e.sales && <Link href={`/admin/sales/${e.sale_id}`} className="text-brand">{e.sales.invoice_no}</Link>}
                          {party && partyHref && <> · <Link href={partyHref} className="text-brand">{party}</Link></>}
                          {e.note && <span className="block text-xs text-muted">{e.note}</span>}
                        </td>
                        <td className="px-3 py-2.5 text-muted">{PAY_METHODS[e.method] ?? e.method}</td>
                        <td className="px-3 py-2.5 text-right text-success">{e.cash > 0 ? formatPKR(e.cash) : ""}</td>
                        <td className="px-3 py-2.5 text-right text-sale">{e.cash < 0 ? formatPKR(-e.cash) : ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <div className="p-4"><Empty>No money in or out on this day.</Empty></div>}
        </Card>
        <div className="space-y-6">
          {(["expense", "cash_in"] as const).map((kind) => (
            <Card key={kind}>
              <h2 className="mb-1 font-semibold">{kind === "expense" ? "Add expense" : "Add cash in"}</h2>
              <p className="mb-3 text-xs text-muted">{kind === "expense" ? "Rent, bills, salary, tea… counts against profit." : "Money put into the drawer that isn't a sale, e.g. starting cash."}</p>
              <form action={ledgerEntry} className="space-y-3">
                <input type="hidden" name="kind" value={kind} /><input type="hidden" name="return" value={back} />
                <Field label="Amount (Rs.)" name="amount" inputMode="numeric" required />
                <Select label="Via" name="method" defaultValue="cash">{Object.entries(PAY_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
                <Field label="What for" name="note" required={kind === "expense"} />
                <Submit className={`w-full ${kind === "expense" ? "!bg-ink" : ""}`}>Save</Submit>
              </form>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
