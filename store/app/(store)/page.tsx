import Link from "next/link";
import { NetworkBg } from "@/components/network-bg";
import { BadgeCheck, Banknote, ChevronRight, Crown, Flame, Headphones, MapPin, RefreshCw, Sparkles, Truck, Wallet } from "lucide-react";
import { BannerCarousel } from "@/components/banner-carousel";
import { CategoryIcon } from "@/components/category-icon";
import { ProductRow } from "@/components/product-card";
import { DealTile, PromoBanner } from "@/components/promo";
import { PaymentMethods } from "@/components/payment-methods";
import { RecentlyViewed } from "@/components/recently-viewed";
import { buttonClass } from "@/components/ui/button";
import { cheapest, getBanners, getBrands, getCatalog, getCategories, isDeal } from "@/lib/catalog";
import { waLink } from "@/lib/shop";
import type { Product } from "@/lib/types";

// ponytail: price bands are fixed; move to admin settings if the shop wants to tune them
const BUDGET_MAX = 50_000;
const FLAGSHIP_MIN = 150_000;

function Heading({ id, title, href }: { id: string; title: string; href: string }) {
  return (
    <div className="mb-4 flex items-end justify-between">
      <h2 id={id} className="text-xl font-bold tracking-tight md:text-2xl">{title}</h2>
      <Link href={href} className="flex items-center text-sm font-semibold text-brand hover:underline">View all <ChevronRight size={16} /></Link>
    </div>
  );
}

function Row({ id, title, href, products, i }: { id: string; title: string; href: string; products: Product[]; i: number }) {
  if (!products.length) return null;
  return (
    <section aria-labelledby={id} className="rise" style={{ "--i": i } as React.CSSProperties}>
      <Heading id={id} title={title} href={href} />
      <ProductRow products={products.slice(0, 10)} />
    </section>
  );
}

// soft tile colours for "Shop by category", repeated in order
const TILE_COLORS = ["bg-[#eceef1]", "bg-[#fde3d0]", "bg-[#f4ecd6]", "bg-[#ece0e0]", "bg-[#e2e5f1]", "bg-[#fde1e1]", "bg-[#e2f1e6]"];

// "Best picks" circles: each one opens a real listing on this site
const picks = [
  { icon: Sparkles, name: "New Arrivals", href: "/category/mobiles?sort=newest", tone: "bg-[#e3efff] text-[#2563eb] ring-[#bcd7ff]" },
  { icon: Flame, name: "Hot Deals", href: "/deals", tone: "bg-[#ffeedd] text-[#ea580c] ring-[#ffd3ad]" },
  { icon: Wallet, name: "Under Rs 50k", href: "/category/mobiles?max=50000", tone: "bg-[#f3e8ff] text-[#9333ea] ring-[#e0c6ff]" },
  { icon: Crown, name: "Flagships", href: "/category/mobiles?sort=price-desc", tone: "bg-[#e8e9ff] text-[#4f46e5] ring-[#c9cbff]" },
  { icon: BadgeCheck, name: "PTA Approved", href: "/category/mobiles?pta=pta", tone: "bg-[#ffe4e6] text-[#e11d48] ring-[#fecdd3]" },
  { icon: RefreshCw, name: "Used Phones", href: "/category/mobiles?condition=used", tone: "bg-[#fefbd8] text-[#a16207] ring-[#f5eba0]" },
  { icon: Headphones, name: "Accessories", href: "/categories", tone: "bg-[#e3f6ea] text-[#16a34a] ring-[#bfe8cd]" },
];

const trust = [
  { icon: Banknote, title: "Cash on Delivery", text: "Pay when it arrives" },
  { icon: Truck, title: "All Pakistan delivery", text: "Charge shown at checkout" },
  { icon: BadgeCheck, title: "Genuine phones", text: "Checked before dispatch" },
  { icon: MapPin, title: "Visit our shop", text: "Cantt Plaza, Abbottabad" },
];

export default async function Home() {
  const [catalog, categories, banners, allBrands] = await Promise.all([getCatalog(), getCategories(), getBanners(), getBrands()]);
  const mobiles = catalog.filter((p) => p.category?.slug === "mobiles");
  // only brands with a phone in the store; a brand appears by itself once its first phone is added
  const brands = allBrands.filter((b) => mobiles.some((p) => p.brandSlug === b.slug)).slice(0, 10);
  const byNewest = [...catalog].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const deals = catalog.filter(isDeal);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-5 md:space-y-14 md:py-8">
      {/* hero banners: shop-managed, swipe on mobile */}
      <section aria-label="Offers" className="rise">
        <BannerCarousel>
          <div className="relative h-full overflow-hidden rounded-3xl bg-brand px-6 py-10 text-white md:px-14 md:py-20">
            <div className="drift absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold/25 blur-3xl" aria-hidden />
            <div className="drift absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-3xl [animation-delay:-4s]" aria-hidden />
            <NetworkBg />
            <svg viewBox="0 0 40 44" className="float absolute right-5 top-5 w-9 drop-shadow-xl md:right-[14%] md:top-[18%] md:w-14" aria-hidden><path d="M20 2 38 12 20 22 2 12Z" fill="#e9d9bd"/><path d="M2 12 20 22V42L2 32Z" fill="#c5a46d"/><path d="M38 12 20 22V42L38 32Z" fill="#a8864f"/></svg>
            <svg viewBox="0 0 40 44" className="float absolute bottom-[16%] right-[30%] hidden w-8 opacity-80 drop-shadow-lg [animation-delay:-3s] md:block" aria-hidden><path d="M20 2 38 12 20 22 2 12Z" fill="#e9d9bd"/><path d="M2 12 20 22V42L2 32Z" fill="#c5a46d"/><path d="M38 12 20 22V42L38 32Z" fill="#a8864f"/></svg>
            <p className="relative text-sm font-semibold uppercase tracking-[0.2em] text-gold">Anmol Mobile</p>
            <h1 className="relative mt-3 max-w-2xl text-3xl font-bold leading-tight tracking-tight md:text-6xl">Original phones.<br />Honest prices.</h1>
            <p className="relative mt-3 max-w-lg text-white/80 md:text-xl">Abbottabad&apos;s trusted mobile shop. Cash on Delivery all over Pakistan.</p>
            <div className="relative mt-7 flex flex-wrap gap-3">
              <Link href="/category/mobiles" className="inline-flex h-12 items-center rounded-full bg-white px-7 font-semibold text-brand hover:bg-gold-soft">Shop mobiles</Link>
              <Link href="/deals" className="inline-flex h-12 items-center rounded-full border border-white/40 px-7 font-semibold hover:bg-white/10">Today&apos;s deals</Link>
            </div>
          </div>
          {banners.map((b) => <PromoBanner key={b.id} banner={b} />)}
        </BannerCarousel>
      </section>

      <section aria-label="Why shop with us" className="rise grid grid-cols-2 gap-3 md:grid-cols-4" style={{ "--i": 1 } as React.CSSProperties}>
        {trust.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 md:p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><Icon size={20} strokeWidth={1.75} aria-hidden /></span>
            <span className="leading-tight"><b className="block text-sm">{title}</b><span className="text-xs text-muted">{text}</span></span>
          </div>
        ))}
      </section>

      <section aria-labelledby="cats" className="rise" style={{ "--i": 2 } as React.CSSProperties}>
        <h2 id="cats" className="mb-4 text-xl font-bold tracking-tight md:text-2xl">Shop by category</h2>
        <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 md:mx-0 md:scroll-px-0 md:px-0">
          {[...categories.map((c) => ({ key: c.slug, href: `/category/${c.slug}`, icon: c.icon, name: c.name })),
            { key: "used", href: "/category/mobiles?condition=used", icon: "refurbished", name: "Used Phones" }].map((c, i) => (
            <Link key={c.key} href={c.href}
              className={`group flex h-32 w-32 shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-2xl px-2 text-center ring-1 ring-black/5 transition-[translate,box-shadow] hover:-translate-y-0.5 hover:shadow-md md:h-36 md:w-40 ${TILE_COLORS[i % TILE_COLORS.length]}`}>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-sm">
                <CategoryIcon icon={c.icon} size={24} />
              </span>
              <span className="text-sm font-semibold leading-tight">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="picks" className="rise" style={{ "--i": 3 } as React.CSSProperties}>
        <h2 id="picks" className="text-xl font-bold tracking-tight md:text-2xl">Explore our best picks</h2>
        <p className="mb-4 text-sm text-muted">New, popular and best-value phones</p>
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 py-2 md:mx-0 md:justify-between md:px-1">
          {picks.map(({ icon: Icon, name, href, tone }) => (
            <Link key={name} href={href}
              className={`flex h-24 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-full text-center ring-2 transition-transform hover:scale-105 md:h-32 md:w-32 ${tone}`}>
              <Icon size={28} strokeWidth={1.75} aria-hidden />
              <span className="px-2 text-xs font-semibold leading-tight text-ink md:text-sm">{name}</span>
            </Link>
          ))}
        </div>
      </section>

      {brands.length > 0 && (
        <section aria-labelledby="brands" className="rise" style={{ "--i": 3 } as React.CSSProperties}>
          <h2 id="brands" className="mb-4 text-xl font-bold tracking-tight md:text-2xl">Shop by brand</h2>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            {brands.map((b) => (
              <Link key={b.slug} href={`/category/mobiles?brand=${b.slug}`} aria-label={b.name}
                className="flex h-16 min-w-28 shrink-0 items-center justify-center rounded-2xl border border-line bg-white px-5 text-sm font-bold tracking-tight hover:border-brand hover:text-brand">
                {/* eslint-disable-next-line @next/next/no-img-element -- small SVG logos */}
                {b.logo_url ? <img src={b.logo_url} alt="" className="h-9 w-24 object-contain" /> : b.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {catalog.length === 0 ? (
        <section className="reveal rounded-3xl border border-line p-10 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">New stock is being added</h2>
          <p className="mt-2 text-muted">Ask us for any phone — we&apos;ll tell you the price and availability right away.</p>
          <a href={waLink("Hi Anmol Mobile, I want to ask about a phone.")} className={`mt-6 ${buttonClass()}`}>Ask on WhatsApp</a>
        </section>
      ) : (
        <>
          {/* "featured" is set by the shop — they mark their best sellers */}
          <Row i={4} id="best" title="Best selling smartphones" href="/category/mobiles" products={mobiles.filter((p) => p.featured)} />

          {deals.length > 0 && (
            <section aria-labelledby="deals" className="rise" style={{ "--i": 5 } as React.CSSProperties}>
              <Heading id="deals" title="Hot deals" href="/deals" />
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
                {deals.slice(0, 4).map((p) => <DealTile key={p.id} product={p} />)}
              </div>
            </section>
          )}

          <Row i={6} id="new" title="New arrivals" href="/category/mobiles?sort=newest" products={byNewest.filter((p) => p.condition === "new" && p.category?.slug === "mobiles")} />
          <Row i={7} id="budget" title="Budget smartphones" href="/category/mobiles?sort=price-asc" products={mobiles.filter((p) => !p.onCall && cheapest(p).price < BUDGET_MAX)} />
          <Row i={8} id="flagship" title="Premium flagships" href="/category/mobiles?sort=price-desc" products={mobiles.filter((p) => !p.onCall && cheapest(p).price >= FLAGSHIP_MIN)} />
          <Row i={9} id="used" title="Used phones" href="/category/mobiles?condition=used" products={mobiles.filter((p) => p.condition === "used")} />
          <Row i={10} id="acc" title="Accessories & more" href="/categories" products={catalog.filter((p) => p.category && p.category.slug !== "mobiles")} />
        </>
      )}

      <RecentlyViewed />

      <section aria-label="Payment and delivery" className="reveal grid gap-3 rounded-3xl bg-surface p-5 md:grid-cols-2 md:p-8">
        <div>
          <h2 className="font-bold">Ways to pay</h2>
          <div className="mt-3"><PaymentMethods /></div>
        </div>
        <div>
          <h2 className="font-bold">Delivery</h2>
          <p className="mt-3 text-sm text-muted">Nationwide by courier. Your city&apos;s delivery charge and time are shown at checkout before you order. Abbottabad customers can also pick up from our shop.</p>
          <Link href="/policies/shipping" className="mt-2 inline-flex items-center text-sm font-semibold text-brand hover:underline">Delivery & returns <ChevronRight size={16} /></Link>
        </div>
      </section>
    </div>
  );
}
