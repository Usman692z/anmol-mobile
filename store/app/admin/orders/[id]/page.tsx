import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, MessageCircle, Phone } from "lucide-react";
import { PrintButton, Submit } from "@/components/admin/client";
import { Card, Notices, StatusPill, inputClass } from "@/components/admin/ui";
import { ORDER_FLOW, STATUS_LABEL, getAdmin } from "@/lib/admin";
import { formatPKR } from "@/lib/format";
import { SHOP } from "@/lib/shop";
import { attachImei, setOrderStatus } from "../../actions";

export const metadata = { title: "Order" };

const pkTime = (s: string) => new Date(s).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

// Ready-made WhatsApp text for the customer at each step
function message(status: string, o: { customer_name: string; order_number: string; total: number }) {
  const hi = `Assalam o Alaikum ${o.customer_name}, this is ${SHOP.name}.`;
  const lines: Record<string, string> = {
    pending: `${hi} We received your order ${o.order_number} (${formatPKR(o.total)}). Please reply YES to confirm it.`,
    confirmed: `${hi} Your order ${o.order_number} is confirmed. We will let you know when it is dispatched.`,
    shipped: `${hi} Your order ${o.order_number} has been dispatched. Please keep ${formatPKR(o.total)} ready for Cash on Delivery.`,
    delivered: `${hi} Your order ${o.order_number} was delivered. Thank you for shopping with us!`,
    cancelled: `${hi} Your order ${o.order_number} has been cancelled. Message us if this is a mistake.`,
  };
  return lines[status];
}
const waTo = (phone: string, text: string) => `https://wa.me/92${phone.replace(/\D/g, "").replace(/^(92|0)/, "")}?text=${encodeURIComponent(text)}`;

export default async function OrderPage({ params, searchParams }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const { db } = await getAdmin();
  const [{ data: o }, { data: items }, { data: history }, { data: units }] = await Promise.all([
    db.from("orders").select("*").eq("id", Number(id)).maybeSingle(),
    db.from("order_items").select("id, name, variant_label, price, qty").eq("order_id", Number(id)),
    db.from("order_status_history").select("status, created_at").eq("order_id", Number(id)).order("created_at"),
    db.from("stock_units").select("imei").eq("order_id", Number(id)),
  ]);
  if (!o) notFound();

  const i = ORDER_FLOW.indexOf(o.status);
  const next = i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : null;
  const canCancel = o.status !== "delivered" && o.status !== "cancelled";
  const ret = `/admin/orders/${o.id}`;

  return (
    <>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink print:hidden"><ChevronLeft size={16} /> Orders</Link>
      <Notices searchParams={searchParams} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight">{o.order_number} <StatusPill status={o.status} /></h1>
          <p className="mt-1 text-sm text-muted">Placed {pkTime(o.created_at)}</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <PrintButton />
          {canCancel && (
            <form action={setOrderStatus}>
              <input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value="cancelled" /><input type="hidden" name="return" value={ret} />
              <Submit confirm={`Cancel order ${o.order_number}? Stock goes back to the shelf.`} className="!bg-white !text-sale border border-sale/40 hover:!bg-sale/5">Cancel order</Submit>
            </form>
          )}
          {next && (
            <form action={setOrderStatus}>
              <input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={next} /><input type="hidden" name="return" value={ret} />
              <Submit>Mark as {STATUS_LABEL[next].toLowerCase()}</Submit>
            </form>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-3 font-semibold">Items</h2>
            <ul className="divide-y divide-line">
              {items?.map((it) => (
                <li key={it.id} className="flex justify-between gap-4 py-3 text-sm">
                  <div><p className="font-medium">{it.name}</p>{it.variant_label && <p className="text-xs text-muted">{it.variant_label}</p>}</div>
                  <p className="shrink-0 text-right">{it.qty} × {formatPKR(it.price)}<br /><b>{formatPKR(it.qty * it.price)}</b></p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatPKR(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{o.delivery_charge === null ? "Not set: tell the customer on call" : o.delivery_charge ? formatPKR(o.delivery_charge) : "Free"}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd>-{formatPKR(o.discount)}</dd></div>}
              <div className="flex justify-between pt-1 text-base font-bold"><dt>Total ({o.payment_method === "cod" ? "Cash on Delivery" : o.payment_method})</dt><dd>{formatPKR(o.total)}</dd></div>
            </dl>
          </Card>

          {(units?.length || o.status === "confirmed" || o.status === "shipped") && (
            <Card>
              <h2 className="mb-1 font-semibold">Phones sent (IMEI)</h2>
              {units?.length ? <p className="mb-3 font-mono text-sm">{units.map((u) => u.imei).join(", ")}</p>
                : <p className="mb-3 text-sm text-muted print:hidden">Scan the IMEI of each phone you pack, so inventory knows which one left.</p>}
              {(o.status === "confirmed" || o.status === "shipped") && (
                <form action={attachImei} className="flex gap-2 print:hidden">
                  <input type="hidden" name="id" value={o.id} /><input type="hidden" name="return" value={ret} />
                  <input name="imei" required placeholder="Scan IMEI and press Enter" aria-label="IMEI" className={inputClass} />
                  <Submit>Add</Submit>
                </form>
              )}
            </Card>
          )}

          <Card className="print:hidden">
            <h2 className="mb-1 font-semibold">Message the customer</h2>
            <p className="mb-3 text-sm text-muted">Opens WhatsApp with the text ready. Check it, then press send.</p>
            <div className="flex flex-wrap gap-2">
              {[o.status, ...(next ? [next] : [])].map((s) => (
                <a key={s} href={waTo(o.phone, message(s, o))} target="_blank" rel="noopener"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366]/10 px-4 text-sm font-semibold text-[#128C7E] hover:bg-[#25D366]/20">
                  <MessageCircle size={16} aria-hidden /> {s === o.status ? `"${STATUS_LABEL[s]}" message` : `"${STATUS_LABEL[s]}" message (next step)`}
                </a>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-semibold">Customer</h2>
            <p className="font-medium">{o.customer_name}</p>
            <a href={`tel:${o.phone}`} className="mt-1 flex items-center gap-1.5 text-sm text-brand"><Phone size={14} aria-hidden /> {o.phone}</a>
            <p className="mt-3 text-sm text-muted">Delivery address</p>
            <p className="text-sm">{o.address}<br />{o.city}</p>
            {o.notes && (<><p className="mt-3 text-sm text-muted">Notes</p><p className="text-sm">{o.notes}</p></>)}
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">History</h2>
            <ol className="space-y-3 border-l border-line pl-4 text-sm">
              {history?.map((h, k) => (
                <li key={k} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand" aria-hidden />
                  <p className="font-medium">{STATUS_LABEL[h.status] ?? h.status}</p>
                  <p className="text-xs text-muted">{pkTime(h.created_at)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
