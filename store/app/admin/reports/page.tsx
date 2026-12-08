import { Card, PageHead, Th, inputClass } from "@/components/admin/ui";
import { getAdmin, pkToday } from "@/lib/admin";
import { formatPKR } from "@/lib/format";

export const metadata = { title: "Reports" };

type Day = { day: string; invoices: number; counter: number; counter_cost: number; refunds: number; returned_cost: number; online: number; online_cost: number; expenses: number; profit: number };

export default async function Reports({ searchParams }: PageProps<"/admin/reports">) {
  const sp = await searchParams;
  const today = pkToday();
  const month = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : today.slice(0, 7);
  const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const to = last < today ? last : today;
  const { db } = await getAdmin();
  const { data } = month <= today.slice(0, 7) ? await db.rpc("daily_report", { p_from: `${month}-01`, p_to: to }) : { data: [] };
  const days = ((data ?? []) as Day[]).map((d) => ({ ...d, sales: Number(d.counter) - Number(d.refunds) + Number(d.online), cost: Number(d.counter_cost) - Number(d.returned_cost) + Number(d.online_cost) }));
  const sum = (k: "sales" | "cost" | "expenses" | "profit" | "invoices") => days.reduce((s, d) => s + Number(d[k]), 0);

  return (
    <>
      <PageHead title="Reports" sub="Daily sales and profit. Profit = sales − cost of items sold − expenses. Counter sales after returns, plus online orders (not cancelled).">
        <form action="/admin/reports" className="flex gap-2">
          <input type="month" name="month" defaultValue={month} max={today.slice(0, 7)} aria-label="Month" className={`${inputClass} w-44`} />
          <button className="inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink">Show</button>
        </form>
      </PageHead>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card><p className="text-xl font-bold">{formatPKR(sum("sales"))}</p><p className="text-sm text-muted">Sales</p></Card>
        <Card><p className="text-xl font-bold">{formatPKR(sum("cost"))}</p><p className="text-sm text-muted">Cost of items sold</p></Card>
        <Card><p className="text-xl font-bold">{formatPKR(sum("expenses"))}</p><p className="text-sm text-muted">Expenses</p></Card>
        <Card className="border-ink"><p className={`text-xl font-bold ${sum("profit") < 0 ? "text-sale" : "text-success"}`}>{formatPKR(sum("profit"))}</p><p className="text-sm text-muted">Profit</p></Card>
      </div>
      <Card className="!p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line bg-surface"><tr><Th>Day</Th><Th className="text-right">Invoices</Th><Th className="text-right">Counter</Th><Th className="text-right">Returns</Th><Th className="text-right">Online</Th><Th className="text-right">Cost</Th><Th className="text-right">Expenses</Th><Th className="text-right">Profit</Th></tr></thead>
            <tbody className="divide-y divide-line">
              {days.map((d) => {
                const quiet = !d.sales && !d.expenses;
                return (
                  <tr key={d.day} className={quiet ? "text-muted" : ""}>
                    <td className="px-3 py-2.5"><a href={`/admin/sales?date=${d.day}`} className="hover:text-brand">{new Date(`${d.day}T00:00:00Z`).toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</a></td>
                    <td className="px-3 py-2.5 text-right">{d.invoices || "—"}</td>
                    <td className="px-3 py-2.5 text-right">{d.counter ? formatPKR(Number(d.counter)) : "—"}</td>
                    <td className="px-3 py-2.5 text-right">{d.refunds ? `−${formatPKR(Number(d.refunds))}` : "—"}</td>
                    <td className="px-3 py-2.5 text-right">{d.online ? formatPKR(Number(d.online)) : "—"}</td>
                    <td className="px-3 py-2.5 text-right">{d.cost ? formatPKR(d.cost) : "—"}</td>
                    <td className="px-3 py-2.5 text-right">{d.expenses ? formatPKR(Number(d.expenses)) : "—"}</td>
                    <td className={`px-3 py-2.5 text-right font-semibold ${Number(d.profit) < 0 ? "text-sale" : ""}`}>{quiet ? "—" : formatPKR(Number(d.profit))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="mt-3 text-xs text-muted">Items sold before their cost price was entered count as zero cost, so profit for them reads high. Stock in sets the cost.</p>
    </>
  );
}
