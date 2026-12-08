"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Banknote } from "lucide-react";
import { useStore } from "@/components/store-provider";
import { Button, buttonClass } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";
import type { DeliveryRate } from "@/lib/types";
import { placeOrder } from "./actions";

const CITIES = ["Abbottabad", "Islamabad", "Rawalpindi", "Lahore", "Karachi", "Peshawar", "Mansehra", "Haripur", "Multan", "Faisalabad", "Quetta", "Sialkot", "Gujranwala", "Mardan", "Swat"];
const field = "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30";

export function CheckoutForm({ rates }: { rates: DeliveryRate[] }) {
  const { cart, ready } = useStore();
  const [state, action, pending] = useActionState(placeOrder, {});
  const [city, setCity] = useState("");

  if (!ready) return <div className="h-64 animate-pulse rounded-3xl bg-surface" />;
  if (!cart.length)
    return (
      <div className="rounded-3xl bg-surface p-12 text-center">
        <p className="text-lg font-medium">Your cart is empty</p>
        <Link href="/" className={`mt-6 ${buttonClass({ variant: "dark" })}`}>Continue shopping</Link>
      </div>
    );

  const rate = rates.find((r) => r.city.toLowerCase() === city.trim().toLowerCase()) ?? rates.find((r) => r.city === "*");
  const subtotal = cart.reduce((n, x) => n + x.price * x.qty, 0);
  const delivery = city.trim() ? (rate?.charge ?? 0) : null;

  return (
    <form action={action} className="grid gap-8 md:grid-cols-[1fr_340px]">
      <input type="hidden" name="items" value={JSON.stringify(cart.map((x) => ({ variant_id: x.variantId, qty: x.qty })))} />
      <div className="space-y-6">
        <fieldset className="space-y-4">
          <legend className="mb-3 text-lg font-semibold">Delivery details</legend>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Full name</span>
            <input name="name" required minLength={2} autoComplete="name" className={field} /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Mobile number</span>
            <input name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="03XX XXXXXXX" pattern="[0-9+\s\-]{10,16}" className={field} />
            <span className="mt-1 block text-xs text-muted">We&apos;ll call or WhatsApp you to confirm the order.</span></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">City</span>
            <input name="city" required list="cities" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} className={field} />
            <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Full address</span>
            <textarea name="address" required minLength={8} rows={3} autoComplete="street-address" placeholder="House, street, area, landmark" className={`${field} h-auto py-3`} /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Order notes <span className="font-normal text-muted">(optional)</span></span>
            <input name="notes" maxLength={300} className={field} /></label>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-lg font-semibold">Payment</legend>
          <label className="flex items-center gap-3 rounded-xl border border-ink p-4">
            <input type="radio" name="payment" value="cod" defaultChecked className="accent-ink" />
            <Banknote size={22} strokeWidth={1.5} className="text-gold-dark" />
            <span><span className="block font-medium">Cash on Delivery</span><span className="text-sm text-muted">Pay when you receive your order</span></span>
          </label>
        </fieldset>
      </div>

      <aside className="h-fit space-y-4 rounded-3xl bg-surface p-6">
        <p className="font-semibold">Order summary</p>
        <ul className="space-y-2 text-sm">
          {cart.map((x) => (
            <li key={x.variantId} className="flex justify-between gap-4">
              <span className="text-muted">{x.name}{x.label ? ` · ${x.label}` : ""} × {x.qty}</span>
              <span className="shrink-0">{formatPKR(x.price * x.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatPKR(subtotal)}</span></div>
          <div className="flex justify-between">
            <span className="text-muted">Delivery{rate?.eta_days && delivery !== null ? ` (${rate.eta_days})` : ""}</span>
            <span>{delivery === null ? "Enter city" : delivery === 0 ? "Free" : formatPKR(delivery)}</span>
          </div>
        </div>
        <div className="flex justify-between border-t border-line pt-4 font-semibold"><span>Total</span><span>{formatPKR(subtotal + (delivery ?? 0))}</span></div>
        {state.error && <p role="alert" className="rounded-xl bg-sale/10 p-3 text-sm text-sale">{state.error}</p>}
        <Button size="lg" variant="dark" className="w-full" disabled={pending}>{pending ? "Placing order…" : "Place order"}</Button>
        <p className="text-center text-xs text-muted">By placing the order you agree to our <Link href="/policies/terms" className="underline">terms of sale</Link>.</p>
      </aside>
    </form>
  );
}
