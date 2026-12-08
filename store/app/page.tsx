import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { buttonClass } from "@/components/ui/button";
import { categories, products } from "@/lib/sample-data";

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-6">
      {/* Hero banner — Phase 1: slider from shop.banners */}
      <section className="flex flex-col justify-center gap-4 rounded-2xl bg-gradient-to-r from-ink to-gray-800 px-6 py-12 text-white md:px-12 md:py-16">
        <span className="w-fit rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">Limited Offer</span>
        <h1 className="max-w-lg text-3xl font-extrabold leading-tight md:text-5xl">iPhone 15 Pro Max — up to 15% off</h1>
        <p className="max-w-md text-white/70">Titanium design · A17 Pro chip · PTA approved with warranty.</p>
        <Link href="/category/mobiles" className={`w-fit ${buttonClass({ size: "lg" })}`}>Shop now</Link>
      </section>

      <section aria-labelledby="cats">
        <h2 id="cats" className="mb-4 text-xl font-bold">Shop by category</h2>
        <div className="grid grid-cols-4 gap-3 md:grid-cols-7">
          {categories.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`}
              className="flex flex-col items-center gap-2 rounded-xl bg-surface p-3 text-center text-xs font-medium hover:bg-gold-soft md:text-sm">
              <span className="text-3xl" aria-hidden>{c.icon}</span>{c.name}
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="deals">
        <div className="mb-4 flex items-end justify-between">
          <h2 id="deals" className="text-xl font-bold">Today&apos;s deals</h2>
          <Link href="/deals" className="text-sm font-semibold text-gold-dark hover:underline">View all</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
