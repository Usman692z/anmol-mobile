import Link from "next/link";
import { Heart, Search, ShoppingCart, Truck, User } from "lucide-react";
import type { Category } from "@/lib/types";

export function SiteHeader({ categories }: { categories: Category[] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-xl">
      <div className="bg-ink text-xs text-white">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4">
          <span className="flex items-center gap-1.5"><Truck size={14} /> Delivery all over Pakistan · Cash on Delivery</span>
          <a href="https://wa.me/923145000994" className="hidden hover:text-gold sm:block">WhatsApp: 0314 5000994</a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="text-xl font-semibold tracking-tight">
          Anmol <span className="text-gold-dark">Mobile</span>
        </Link>

        <form action="/search" className="relative order-last w-full md:order-none md:max-w-xl md:flex-1" role="search">
          <label htmlFor="q" className="sr-only">Search</label>
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="q" name="q" type="search" placeholder="Search phones, brands, accessories"
            className="h-11 w-full rounded-full bg-surface pl-11 pr-4 text-sm outline-none ring-gold transition focus:bg-white focus:ring-2"
          />
        </form>

        <nav className="ml-auto flex items-center md:ml-auto" aria-label="Account">
          <Link href="/account" aria-label="Account" className="hidden h-11 w-11 items-center justify-center rounded-full hover:bg-surface md:flex"><User size={21} strokeWidth={1.75} /></Link>
          <Link href="/wishlist" aria-label="Wishlist" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><Heart size={21} strokeWidth={1.75} /></Link>
          {/* Phase 1: count badge appears only when the cart has items */}
          <Link href="/cart" aria-label="Cart" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><ShoppingCart size={21} strokeWidth={1.75} /></Link>
        </nav>
      </div>

      <nav aria-label="Categories" className="mx-auto hidden max-w-7xl gap-6 overflow-x-auto px-4 pb-2 text-sm font-medium md:flex">
        {categories.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} className="whitespace-nowrap py-1 text-muted hover:text-ink">{c.name}</Link>
        ))}
      </nav>
    </header>
  );
}
