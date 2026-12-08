"use client";
import { useActionState } from "react";
import { OrderSummary } from "@/components/order-summary";
import { Button } from "@/components/ui/button";
import { trackOrder } from "./actions";

const field = "h-12 w-full rounded-xl border border-line px-4 outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export function TrackForm() {
  const [state, action, pending] = useActionState(trackOrder, {});
  return (
    <div className="mt-8 space-y-8">
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label><span className="sr-only">Order number</span><input name="number" required placeholder="Order number" autoCapitalize="characters" className={field} /></label>
        <label><span className="sr-only">Mobile number</span><input name="phone" required type="tel" inputMode="tel" placeholder="03XX XXXXXXX" className={field} /></label>
        <Button size="lg" variant="dark" disabled={pending}>{pending ? "Checking…" : "Track"}</Button>
      </form>
      {state.error && <p role="alert" className="rounded-xl bg-sale/10 p-3 text-sm text-sale">{state.error}</p>}
      {state.order && (
        <section aria-label={`Order ${state.order.order_number}`}>
          <h2 className="mb-4 text-xl font-semibold">Order {state.order.order_number}</h2>
          <OrderSummary order={state.order} />
        </section>
      )}
    </div>
  );
}
