"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Banknote, Minus, Plus, RotateCcw, Smartphone, Trash2, Truck } from "lucide-react";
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
      <div className="rounded-3xl border border-line bg-white p-12 text-center">
        <p className="text-lg font-bold">Your cart is empty</p>
        <p className="mt-1 text-sm text-muted">Phones you add will show up here.</p>
        <Link href="/category/mobiles" className={`mt-6 ${buttonClass()}`}>Shop mobiles</Link>
      </div>
    );

  const subtotal = cart.reduce((n, x) => n + x.price * x.qty, 0);
  return (
    <div className="grid gap-6 pb-24 md:grid-cols-[1fr_340px] md:pb-0">
      <ul className="space-y-3">
        {cart.map((x) => (
          <li key={x.variantId} className="flex gap-4 rounded-2xl border border-line bg-white p-3 md:p-4">
            <Link href={`/product/${x.slug}`} className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- product photo */}
              {x.image ? <img src={x.image} alt="" className="h-full w-full object-contain p-2" /> : <Smartphone size={32} strokeWidth={1} className="text-black/20" />}
            </Link>
            <div className="flex flex-1 flex-col">
              <Link href={`/product/${x.slug}`} className="text-sm font-semibold hover:text-brand md:text-base">{x.name}</Link>
              {x.label && <span className="text-sm text-muted">{x.label}</span>}
              <div className="mt-auto flex items-center justify-between pt-3">
                <div className="flex items-center rounded-full border border-line">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty(x.variantId, x.qty - 1)} disabled={x.qty <= 1} className="flex h-9 w-9 items-center justify-center disabled:opacity-30"><Minus size={16} /></button>
                  <span className="w-6 text-center text-sm" aria-live="polite">{x.qty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty(x.variantId, x.qty + 1)} disabled={x.qty >= 5} className="flex h-9 w-9 items-center justify-center disabled:opacity-30"><Plus size={16} /></button>
                </div>
                <span className="whitespace-nowrap font-bold">{formatPKR(x.price * x.qty)}</span>
              </div>
            </div>
            <button type="button" aria-label={`Remove ${x.name}`} onClick={() => remove(x.variantId)} className="self-start p-2 text-muted hover:text-sale"><Trash2 size={18} /></button>
          </li>
        ))}
      </ul>

      <aside className="h-fit space-y-4 rounded-3xl border border-line bg-white p-6 shadow-[0_12px_32px_-16px_rgba(36,35,41,0.15)] md:sticky md:top-40">
        <p className="text-lg font-bold">Order summary</p>
        <div className="flex justify-between text-sm"><span className="text-muted">Subtotal ({cart.reduce((n, x) => n + x.qty, 0)} items)</span><span>{formatPKR(subtotal)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-muted">Delivery</span><span>At checkout</span></div>
        <div className="flex justify-between border-t border-line pt-4 text-lg font-bold"><span>Total</span><span>{formatPKR(subtotal)}</span></div>
        <div className="hidden md:block"><Link href="/checkout" className={`w-full ${buttonClass({ size: "lg" })}`}>Proceed to checkout</Link></div>
        <ul className="space-y-2 border-t border-line pt-4 text-xs text-muted">
          <li className="flex items-center gap-2"><Banknote size={16} className="text-brand" aria-hidden /> Cash on Delivery · no advance payment</li>
          <li className="flex items-center gap-2"><Truck size={16} className="text-brand" aria-hidden /> Delivery all over Pakistan</li>
          <li className="flex items-center gap-2"><RotateCcw size={16} className="text-brand" aria-hidden /> <Link href="/policies/warranty-returns" className="hover:underline">Warranty & returns policy</Link></li>
        </ul>
      </aside>

      {/* phone: checkout bar sits above the bottom nav */}
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+3.6rem)] z-30 flex items-center gap-3 border-t border-line bg-white px-4 py-3 md:hidden">
        <span className="leading-tight"><span className="block text-xs text-muted">Total</span><b>{formatPKR(subtotal)}</b></span>
        <Link href="/checkout" className={`ml-auto flex-1 ${buttonClass({ size: "lg" })}`}>Checkout</Link>
      </div>
    </div>
  );
}
