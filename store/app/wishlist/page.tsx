"use client";
import Link from "next/link";
import { Smartphone, X } from "lucide-react";
import { useStore } from "@/components/store-provider";
import { buttonClass } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";

export default function WishlistPage() {
  const { wishlist, toggleWish, ready } = useStore();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <title>Wishlist | Anmol Mobile</title>
      <h1 className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">Wishlist</h1>
      {!ready ? (
        <div className="h-40 animate-pulse rounded-2xl bg-surface" />
      ) : !wishlist.length ? (
        <div className="rounded-3xl bg-surface p-12 text-center">
          <p className="text-lg font-medium">Nothing saved yet</p>
          <p className="mt-1 text-muted">Tap the heart on any phone to save it here.</p>
          <Link href="/category/mobiles" className={`mt-6 ${buttonClass({ variant: "dark" })}`}>Browse mobiles</Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {wishlist.map((w) => (
            <li key={w.slug} className="relative">
              <Link href={`/product/${w.slug}`} className="flex aspect-square items-center justify-center rounded-2xl bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element -- product photo */}
                {w.image ? <img src={w.image} alt={w.name} className="h-full w-full object-contain p-6" /> : <Smartphone size={56} strokeWidth={1} className="text-black/15" />}
              </Link>
              <button type="button" aria-label={`Remove ${w.name}`} onClick={() => toggleWish(w)} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-sale"><X size={18} /></button>
              <Link href={`/product/${w.slug}`} className="mt-3 block px-1 text-[15px] font-medium hover:text-brand">{w.name}</Link>
              <p className="px-1 text-sm text-muted">From {formatPKR(w.price)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
