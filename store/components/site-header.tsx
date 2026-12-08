import Image from "next/image";
import Link from "next/link";
import { Heart, MapPin, Search, User } from "lucide-react";
import { getCategories } from "@/lib/catalog";
import { SHOP, waLink } from "@/lib/shop";
import { CartLink } from "./store-buttons";
import { MenuDrawer } from "./menu-drawer";

export async function SiteHeader() {
  const categories = await getCategories();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 shadow-[0_4px_16px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-x-6 px-4 pt-3 md:pb-3">
        <Link href="/" className="flex flex-col gap-1 leading-tight">
          <Image src="/brand/anmol-mobile-wordmark.svg" alt="Anmol Mobile" width={110} height={36} unoptimized priority className="h-auto" />
          <span className="flex items-center gap-1 whitespace-nowrap text-[13px] text-muted">
            <MapPin size={14} className="text-brand" aria-hidden /> Deliver to <b className="font-semibold text-ink">all Pakistan</b><span className="hidden sm:inline"> · Cash on Delivery</span>
          </span>
        </Link>

        <form action="/search" role="search" className="relative hidden flex-1 md:block md:max-w-xl">
          <SearchField id="q-desktop" />
        </form>

        <nav className="ml-auto flex items-center" aria-label="Account">
          <a href={waLink()} className="mr-3 hidden text-sm text-muted hover:text-ink lg:block">WhatsApp {SHOP.phoneDisplay}</a>
          <Link href="/account" aria-label="Account" className="hidden h-11 w-11 items-center justify-center rounded-full hover:bg-surface md:flex"><User size={21} strokeWidth={1.75} /></Link>
          <Link href="/wishlist" aria-label="Wishlist" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><Heart size={21} strokeWidth={1.75} /></Link>
          <CartLink className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface" />
        </nav>
      </div>

      {/* mobile: menu button + search pill, like big-box store apps */}
      <div className="flex items-center gap-3 px-4 py-3 md:hidden">
        <MenuDrawer categories={categories} />
        <form action="/search" role="search" className="relative flex-1"><SearchField id="q" /></form>
      </div>

      <nav aria-label="Categories" className="mx-auto hidden max-w-7xl items-center gap-6 overflow-x-auto px-4 pb-2 text-sm font-medium md:flex">
        <MenuDrawer categories={categories} />
        {categories.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} className="whitespace-nowrap py-1 text-muted hover:text-ink">{c.name}</Link>
        ))}
        <Link href="/category/mobiles?condition=used" className="whitespace-nowrap py-1 text-muted hover:text-ink">Used Phones</Link>
        <Link href="/deals" className="whitespace-nowrap py-1 font-semibold text-sale hover:text-ink">Deals</Link>
        <Link href="/store" className="ml-auto whitespace-nowrap py-1 text-muted hover:text-ink">Visit our store</Link>
      </nav>
    </header>
  );
}

function SearchField({ id }: { id: string }) {
  return (
    <>
      <label htmlFor={id} className="sr-only">Search</label>
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input id={id} name="q" type="search" placeholder="Search phones, brands, accessories"
        className="h-11 w-full rounded-full bg-surface pl-11 pr-4 text-sm outline-none ring-gold transition focus:bg-white focus:ring-2" />
    </>
  );
}
