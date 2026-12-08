"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ChevronRight, CircleHelp, Heart, Headset, MapPin, Menu, ShoppingBag, Tag, Truck, User, X } from "lucide-react";
import type { Category } from "@/lib/types";
import { waLink } from "@/lib/shop";
import { CategoryIcon } from "./category-icon";
import { useStore } from "./store-provider";

const row = "flex min-h-14 items-center gap-4 border-b border-line px-5 text-[15px] hover:bg-surface";

function Row({ href, icon, children, bold, external }: { href: string; icon: React.ReactNode; children: React.ReactNode; bold?: boolean; external?: boolean }) {
  const inner = <>{icon}<span className={`flex-1 ${bold ? "font-semibold" : ""}`}>{children}</span><ChevronRight size={18} className="text-muted" aria-hidden /></>;
  return external
    ? <a href={href} target="_blank" rel="noopener" className={row}>{inner}</a>
    : <Link href={href} className={row}>{inner}</Link>;
}

// Native <dialog>: focus trap, Esc to close and backdrop come free.
export function MenuDrawer({ categories }: { categories: Category[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { cart, wishlist } = useStore();
  const count = cart.reduce((n, x) => n + x.qty, 0);
  const i = { size: 22, strokeWidth: 1.6, className: "text-brand", "aria-hidden": true } as const;

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-label="Open menu"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface hover:bg-line">
        <Menu size={20} />
      </button>
      <dialog ref={ref} aria-label="Menu"
        // a click on the backdrop or any link closes the drawer
        onClick={(e) => { if (e.target === ref.current || (e.target as HTMLElement).closest("a")) ref.current?.close(); }}
        className="drawer m-0 h-dvh max-h-none w-[min(86vw,380px)] max-w-none overflow-y-auto bg-white p-0 text-ink backdrop:bg-black/40">
        <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-line bg-white px-5">
          <Image src="/brand/anmol-mobile-wordmark.svg" alt="Anmol Mobile" width={98} height={32} unoptimized className="h-auto" />
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close menu" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><X size={22} /></button>
        </div>
        <nav aria-label="Menu">
          <Row href="/account" icon={<User {...i} />} bold>Sign in / My account</Row>
          <div className="h-3 bg-surface" />
          <Row href="/cart" icon={<ShoppingBag {...i} />} bold>Cart{count > 0 && <span className="ml-2 rounded-full bg-brand px-2 text-xs font-semibold text-white">{count}</span>}</Row>
          <Row href="/wishlist" icon={<Heart {...i} />} bold>Wishlist{wishlist.length > 0 && <span className="ml-2 text-sm font-normal text-muted">({wishlist.length})</span>}</Row>
          <Row href={waLink("Hi Anmol Mobile, I need help.")} icon={<Headset {...i} />} bold external>Support on WhatsApp</Row>
          <Row href="/track" icon={<Truck {...i} />}>Track order</Row>
          <Row href="/deals" icon={<Tag {...i} />}>Deals</Row>
          <Row href="/faq" icon={<CircleHelp {...i} />}>Help</Row>
          <Row href="/store" icon={<MapPin {...i} />}>Our location</Row>
          <p className="px-5 pb-2 pt-6 text-sm text-muted">Categories</p>
          {categories.map((c) => (
            <Row key={c.id} href={`/category/${c.slug}`} icon={<CategoryIcon icon={c.icon} size={22} className="text-muted" />}>{c.name}</Row>
          ))}
          <Row href="/category/mobiles?condition=used" icon={<CategoryIcon icon="refurbished" size={22} className="text-muted" />}>Used Phones</Row>
        </nav>
      </dialog>
    </>
  );
}
