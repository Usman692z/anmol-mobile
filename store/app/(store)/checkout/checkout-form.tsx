"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Banknote, Lock, Smartphone } from "lucide-react";
import { SOON } from "@/components/payment-methods";
import { useStore } from "@/components/store-provider";
import { Button, buttonClass } from "@/components/ui/button";
import { ALL_CITIES, CITIES_BY_PROVINCE, CITY_KEY, PROVINCES, rateFor } from "@/lib/delivery";
import { formatPKR } from "@/lib/format";
import type { DeliveryRate } from "@/lib/types";
import { placeOrder } from "./actions";

const field = "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15";
const label = "mb-1.5 block text-sm font-medium";

function Card({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-3xl border border-line bg-white p-5 md:p-6">
      <legend className="sr-only">{title}</legend>
      <p className="mb-5 flex items-center gap-3 text-lg font-bold" aria-hidden>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-sm text-white">{n}</span>{title}
      </p>
      {children}
    </fieldset>
  );
}

export function CheckoutForm({ rates }: { rates: DeliveryRate[] }) {
  const { cart, ready } = useStore();
  const [state, action, pending] = useActionState(placeOrder, {});
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill the city picked on a product page
  useEffect(() => setCity(localStorage.getItem(CITY_KEY) ?? ""), []);

  if (!ready) return <div className="h-64 animate-pulse rounded-3xl bg-surface" />;
  if (!cart.length)
    return (
      <div className="rounded-3xl border border-line bg-white p-12 text-center">
        <p className="text-lg font-bold">Your cart is empty</p>
        <Link href="/" className={`mt-6 ${buttonClass()}`}>Continue shopping</Link>
      </div>
    );

  const rate = city.trim() ? rateFor(rates, city) : undefined;
  const subtotal = cart.reduce((n, x) => n + x.price * x.qty, 0);
  const delivery = rate ? rate.charge : null;
  const cities = province ? CITIES_BY_PROVINCE[province] : ALL_CITIES;

  return (
    <form action={action} className="grid gap-6 md:grid-cols-[1fr_360px]">
      <input type="hidden" name="items" value={JSON.stringify(cart.map((x) => ({ variant_id: x.variantId, qty: x.qty })))} />
      <div className="space-y-5">
        <Card n={1} title="Contact">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block"><span className={label}>Full name</span>
              <input name="name" required minLength={2} autoComplete="name" className={field} /></label>
            <label className="block"><span className={label}>Mobile number</span>
              <span className="flex">
                <span className="flex h-12 items-center rounded-l-xl border border-r-0 border-line bg-surface px-3 text-[15px] font-medium">+92</span>
                <input name="phone" required type="tel" inputMode="tel" autoComplete="tel-national" placeholder="3XX XXXXXXX" pattern="[0-9\s\-]{10,13}"
                  title="10-digit mobile number, e.g. 300 1234567" className={`${field} rounded-l-none`} />
              </span>
              <span className="mt-1 block text-xs text-muted">We&apos;ll call or WhatsApp you to confirm the order.</span></label>
          </div>
        </Card>

        <Card n={2} title="Delivery address">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block"><span className={label}>Province</span>
              <select name="province" required value={province} onChange={(e) => setProvince(e.target.value)} className={field}>
                <option value="" disabled>Select province</option>
                {PROVINCES.map((p) => <option key={p}>{p}</option>)}
              </select></label>
            <label className="block"><span className={label}>City</span>
              <input name="city" required list="cities" autoComplete="address-level2" value={city}
                onChange={(e) => { setCity(e.target.value); localStorage.setItem(CITY_KEY, e.target.value); }} className={field} />
              <datalist id="cities">{cities.map((c) => <option key={c} value={c} />)}</datalist></label>
            <label className="block md:col-span-2"><span className={label}>Area / Sector / Mohalla</span>
              <input name="area" required minLength={2} autoComplete="address-level3" placeholder="e.g. Jinnahabad, Supply Bazar" className={field} /></label>
            <label className="block md:col-span-2"><span className={label}>Street address</span>
              <input name="street" required minLength={4} autoComplete="street-address" placeholder="House no., street, nearby landmark" className={field} /></label>
            <label className="block md:col-span-2"><span className={label}>Order notes <span className="font-normal text-muted">(optional)</span></span>
              <input name="notes" maxLength={300} placeholder="e.g. call before delivery" className={field} /></label>
          </div>
        </Card>

        <Card n={3} title="Payment">
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-brand bg-brand-soft p-4">
              <input type="radio" name="payment" value="cod" defaultChecked className="h-4 w-4 accent-brand" />
              <Banknote size={22} strokeWidth={1.5} className="text-brand" aria-hidden />
              <span><span className="block font-semibold">Cash on Delivery</span><span className="text-sm text-muted">Pay the courier when your order arrives</span></span>
            </label>
            {/* shown but disabled until the shop actually takes these */}
            {SOON.map((m) => (
              <label key={m} className="flex items-center gap-3 rounded-2xl border border-line p-4 text-muted">
                <input type="radio" name="payment" disabled className="h-4 w-4" />
                <Smartphone size={22} strokeWidth={1.5} aria-hidden />
                <span className="flex-1">{m}</span><span className="rounded-full bg-surface px-2 py-0.5 text-xs">Coming soon</span>
              </label>
            ))}
          </div>
        </Card>
      </div>

      <aside className="h-fit space-y-4 rounded-3xl border border-line bg-white p-6 shadow-[0_12px_32px_-16px_rgba(36,35,41,0.15)] md:sticky md:top-40">
        <p className="text-lg font-bold">Order summary</p>
        <ul className="space-y-3 text-sm">
          {cart.map((x) => (
            <li key={x.variantId} className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element -- product photo */}
                {x.image ? <img src={x.image} alt="" className="h-full w-full object-contain p-1" /> : <Smartphone size={20} strokeWidth={1} className="text-black/20" aria-hidden />}
              </span>
              <span className="flex-1 leading-snug">{x.name}{x.label && <span className="block text-xs text-muted">{x.label}</span>}<span className="text-xs text-muted">Qty {x.qty}</span></span>
              <span className="shrink-0 font-medium">{formatPKR(x.price * x.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatPKR(subtotal)}</span></div>
          <div className="flex justify-between">
            <span className="text-muted">Delivery{rate?.eta_days ? ` (${rate.eta_days})` : ""}</span>
            <span className={delivery === 0 ? "font-semibold text-success" : ""}>{!city.trim() ? "Enter city" : delivery === null ? "Confirmed on call" : delivery === 0 ? "Free" : formatPKR(delivery)}</span>
          </div>
        </div>
        <div className="flex justify-between border-t border-line pt-4 text-lg font-bold"><span>Total{city.trim() && delivery === null && <span className="block text-xs font-normal text-muted">+ delivery, confirmed on call</span>}</span><span>{formatPKR(subtotal + (delivery ?? 0))}</span></div>
        {state.error && <p role="alert" className="rounded-xl bg-sale/10 p-3 text-sm text-sale">{state.error}</p>}
        <Button size="lg" className="w-full" disabled={pending}>{pending ? "Placing order…" : "Place order"}</Button>
        <p className="flex items-center justify-center gap-1 text-center text-xs text-muted">
          <Lock size={12} aria-hidden /> No advance payment. By ordering you agree to our <Link href="/policies/terms" className="underline">terms</Link>.
        </p>
      </aside>
    </form>
  );
}
