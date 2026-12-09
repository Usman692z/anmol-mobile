import { Check } from "lucide-react";
import { formatPKR } from "@/lib/format";
import type { TrackedOrder } from "@/lib/types";

const STEPS = ["pending", "confirmed", "shipped", "delivered"] as const;
const LABEL: Record<string, string> = { pending: "Order placed", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };

export function OrderSummary({ order }: { order: TrackedOrder }) {
  const reached = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  return (
    <div className="space-y-6">
      {order.status === "cancelled" ? (
        <p className="rounded-2xl bg-sale/10 p-4 font-medium text-sale">This order was cancelled.</p>
      ) : (
        <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col items-center gap-2 text-center text-xs">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full ${i <= reached ? "bg-ink text-white" : "bg-surface text-muted"}`}>
                {i <= reached ? <Check size={16} /> : i + 1}
              </span>
              <span className={i <= reached ? "font-medium" : "text-muted"}>{LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="rounded-3xl bg-surface p-6">
        <ul className="space-y-2 text-sm">
          {order.items.map((x, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span>{x.name}{x.variant ? <span className="text-muted"> · {x.variant}</span> : null} × {x.qty}</span>
              <span className="shrink-0">{formatPKR(x.price * x.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatPKR(order.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Delivery to {order.city}</span><span>{order.delivery_charge === null ? "Confirmed on call" : order.delivery_charge ? formatPKR(order.delivery_charge) : "Free"}</span></div>
          <div className="flex justify-between pt-2 font-semibold"><span>Total (Cash on Delivery){order.delivery_charge === null && " + delivery"}</span><span>{formatPKR(order.total)}</span></div>
        </div>
      </div>
    </div>
  );
}
