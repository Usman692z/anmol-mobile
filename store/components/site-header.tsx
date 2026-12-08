import Link from "next/link";
import { Heart, Search, ShoppingCart, Truck, User } from "lucide-react";
import type { Category } from "@/lib/types";

export function SiteHeader({ categories }: { categories: Category[] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="bg-ink text-xs text-white">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4">
          <span className="flex items-center gap-1.5"><Truck size={14} /> Delivery all over Pakistan · Cash on Delivery</span>
          <a href="https://wa.me/923145000994" className="hidden hover:text-gold sm:block">WhatsApp: 0314 5000994</a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight">
          ANMOL <span className="text-gold-dark">MOBILE</span>
        </Link>

        <form action="/search" className="order-last flex w-full md:order-none md:flex-1" role="search">
          <label htmlFor="q" className="sr-only">Search</label>
          <input
            id="q" name="q" type="search" placeholder="Search phones, brands, accessories…"
            className="h-11 w-full rounded-l-lg border border-r-0 border-line bg-surface px-4 text-sm outline-none focus:border-gold focus:bg-white"
          />
          <button aria-label="Search" className="flex h-11 w-12 items-center justify-center rounded-r-lg bg-gold text-ink hover:bg-gold-dark hover:text-white">
            <Search size={20} />
          </button>
        </form>

        <nav className="ml-auto flex items-center gap-1 md:ml-0" aria-label="Account">
          <Link href="/account" aria-label="Account" className="hidden rounded-lg p-2 hover:bg-surface md:block"><User size={22} /></Link>
          <Link href="/wishlist" aria-label="Wishlist" className="rounded-lg p-2 hover:bg-surface"><Heart size={22} /></Link>
          <Link href="/cart" aria-label="Cart" className="relative rounded-lg p-2 hover:bg-surface">
            <ShoppingCart size={22} />
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sale px-1 text-[10px] font-bold text-white">0</span>
          </Link>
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
