"use client";
import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { ALL_CITIES, CITY_KEY, rateFor } from "@/lib/delivery";
import { formatPKR } from "@/lib/format";
import type { DeliveryRate } from "@/lib/types";

// Charge + time come only from the shop's delivery_rates table — nothing promised that isn't there.
export function DeliveryEstimate({ rates }: { rates: DeliveryRate[] }) {
  const [city, setCity] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the remembered city
  useEffect(() => setCity(localStorage.getItem(CITY_KEY) ?? ""), []);
  const rate = city.trim() ? rateFor(rates, city) : undefined;

  if (!rates.length) return (
    <p className="flex items-center gap-3 rounded-2xl border border-line p-4 text-sm text-muted">
      <Truck size={20} strokeWidth={1.6} className="shrink-0 text-brand" aria-hidden />
      Delivery charge is confirmed on call before dispatch · Cash on Delivery available
    </p>
  );

  return (
    <div className="rounded-2xl border border-line p-4">
      <label className="flex items-center gap-3">
        <Truck size={20} strokeWidth={1.6} className="shrink-0 text-brand" aria-hidden />
        <span className="text-sm font-semibold">Deliver to</span>
        <input list="pdp-cities" value={city} placeholder="Your city"
          onChange={(e) => { setCity(e.target.value); localStorage.setItem(CITY_KEY, e.target.value); }}
          className="h-10 min-w-0 flex-1 rounded-lg border border-line px-3 text-sm outline-none focus:border-brand" />
        <datalist id="pdp-cities">{ALL_CITIES.map((c) => <option key={c} value={c} />)}</datalist>
      </label>
      <p className="mt-2 pl-8 text-sm text-muted" aria-live="polite">
        {!rate ? (city.trim() ? "Delivery charge for your city is confirmed on call · Cash on Delivery available" : "Enter your city to see the delivery charge.")
          : <>Delivery: <b className="text-ink">{rate.charge === 0 ? "Free" : formatPKR(rate.charge)}</b>{rate.eta_days && <> · usually {rate.eta_days}</>} · Cash on Delivery available</>}
      </p>
    </div>
  );
}
