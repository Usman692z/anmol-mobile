import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { ProductCard } from "@/components/product-card";
import { buttonClass } from "@/components/ui/button";
import { categories, products } from "@/lib/sample-data";

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-6">
      {/* Hero — Phase 1: slider from shop.banners with product photo */}
      <section className="flex flex-col items-center gap-3 rounded-3xl bg-surface px-6 py-16 text-center md:py-24">
        <p className="text-sm font-semibold text-gold-dark">Limited offer</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">iPhone 15 Pro Max</h1>
        <p className="max-w-xl text-lg text-muted md:text-2xl md:tracking-tight">Titanium. Up to 15% off.</p>
        <div className="mt-4 flex items-center gap-6">
          <Link href="/product/iphone-15-pro-max" className={buttonClass({ variant: "dark" })}>Buy now</Link>
          <Link href="/category/mobiles" className="flex items-center text-sm font-medium text-gold-dark hover:underline">
            All iPhones <ChevronRight size={16} />
          </Link>
        </div>
      </section>

      <section aria-labelledby="cats">
        <h2 id="cats" className="mb-5 text-2xl font-semibold tracking-tight">Shop by category</h2>
        <div className="grid grid-cols-4 gap-x-2 gap-y-5 md:grid-cols-7">
          {categories.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} className="group flex flex-col items-center gap-2 text-center">
              <span className="flex aspect-square w-full max-w-24 items-center justify-center rounded-2xl bg-surface text-ink transition-colors group-hover:bg-gold-soft group-hover:text-gold-dark">
                <CategoryIcon icon={c.icon} size={30} />
              </span>
              <span className="text-xs font-medium md:text-sm">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="deals">
        <div className="mb-5 flex items-end justify-between">
          <h2 id="deals" className="text-2xl font-semibold tracking-tight">Today&apos;s deals</h2>
          <Link href="/deals" className="flex items-center text-sm font-medium text-gold-dark hover:underline">
            View all <ChevronRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
