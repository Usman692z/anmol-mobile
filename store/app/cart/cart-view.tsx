"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, Smartphone, Trash2 } from "lucide-react";
import { useStore } from "@/components/store-provider";
import { buttonClass } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";

type Live = Record<number, { price: number; stock: number | null }>;

export function CartView({ live }: { live: Live }) {
  const { cart, ready, setQty, remove, add } = useStore();

  // refresh stored prices with today's prices; drop items no longer sold
  useEffect(() => {
    if (!ready) return;
    for (const item of cart) {
      const now = live[item.variantId];
      if (!now || now.stock === 0) remove(item.variantId);
      else if (now.price !== item.price) add({ ...item, price: now.price }, 0);
    }
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps -- run once after the cart loads

  if (!ready) return <div className="h-40 animate-pulse rounded-2xl bg-surface" />;
  if (!cart.length)
    return (
      <div className="rounded-3xl bg-surface p-12 text-center">
        <p className="text-lg font-medium">Your cart is empty</p>
        <Link href="/category/mobiles" className={`mt-6 ${buttonClass({ variant: "dark" })}`}>Shop mobiles</Link>
      </div>
    );

  const subtotal = cart.reduce((n, x) => n + x.price * x.qty, 0);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-line">
        {cart.map((x) => (
          <li key={x.variantId} className="flex gap-4 py-5">
            <Link href={`/product/${x.slug}`} className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- product photo */}
              {x.image ? <img src={x.image} alt="" className="h-full w-full object-contain p-2" /> : <Smartphone size={32} strokeWidth={1} className="text-black/20" />}
            </Link>
            <div className="flex flex-1 flex-col">
              <Link href={`/product/${x.slug}`} className="font-medium hover:text-gold-dark">{x.name}</Link>
              {x.label && <span className="text-sm text-muted">{x.label}</span>}
              <div className="mt-auto flex items-center justify-between pt-3">
                <div className="flex items-center rounded-full border border-line">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty(x.variantId, x.qty - 1)} disabled={x.qty <= 1} className="flex h-9 w-9 items-center justify-center disabled:opacity-30"><Minus size={16} /></button>
                  <span className="w-6 text-center text-sm" aria-live="polite">{x.qty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty(x.variantId, x.qty + 1)} disabled={x.qty >= 5} className="flex h-9 w-9 items-center justify-center disabled:opacity-30"><Plus size={16} /></button>
                </div>
                <span className="font-semibold">{formatPKR(x.price * x.qty)}</span>
              </div>
            </div>
            <button type="button" aria-label={`Remove ${x.name}`} onClick={() => remove(x.variantId)} className="self-start p-2 text-muted hover:text-sale"><Trash2 size={18} /></button>
          </li>
        ))}
      </ul>

      <aside className="h-fit space-y-4 rounded-3xl bg-surface p-6">
        <div className="flex justify-between text-sm"><span className="text-muted">Subtotal</span><span>{formatPKR(subtotal)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-muted">Delivery</span><span>Calculated at checkout</span></div>
        <div className="flex justify-between border-t border-line pt-4 font-semibold"><span>Total</span><span>{formatPKR(subtotal)}</span></div>
        <Link href="/checkout" className={`w-full ${buttonClass({ variant: "dark", size: "lg" })}`}>Checkout</Link>
        <p className="text-center text-xs text-muted">Cash on Delivery · No advance payment</p>
      </aside>
    </div>
  );
}
