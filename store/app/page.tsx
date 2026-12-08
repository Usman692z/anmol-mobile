import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { ProductGrid } from "@/components/product-card";
import { buttonClass } from "@/components/ui/button";
import { getBanners, getCatalog, getCategories, isDeal } from "@/lib/catalog";
import { SHOP, waLink } from "@/lib/shop";
import type { Product } from "@/lib/types";

function Section({ id, title, href, products }: { id: string; title: string; href: string; products: Product[] }) {
  if (!products.length) return null;
  return (
    <section aria-labelledby={id}>
      <div className="mb-5 flex items-end justify-between">
        <h2 id={id} className="text-2xl font-semibold tracking-tight">{title}</h2>
        <Link href={href} className="flex items-center text-sm font-medium text-gold-dark hover:underline">View all <ChevronRight size={16} /></Link>
      </div>
      <ProductGrid products={products.slice(0, 8)} />
    </section>
  );
}

export default async function Home() {
  const [catalog, categories, banners] = await Promise.all([getCatalog(), getCategories(), getBanners()]);
  const hero = banners[0];

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-6">
      <section className="flex flex-col items-center gap-3 rounded-3xl bg-surface px-6 py-16 text-center md:py-24">
        {hero?.tag && <p className="text-sm font-semibold text-gold-dark">{hero.tag}</p>}
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">{hero?.title ?? "Original phones. Honest prices."}</h1>
        <p className="max-w-xl text-lg text-muted md:text-2xl md:tracking-tight">
          {hero?.subtitle ?? `Abbottabad's trusted mobile shop since ${SHOP.since}. Delivered all over Pakistan.`}
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element -- banner art uploaded by the shop */}
        {hero?.image_url && <img src={hero.image_url} alt="" className="mt-4 max-h-72 object-contain" />}
        <div className="mt-4 flex items-center gap-6">
          <Link href={hero?.link ?? "/category/mobiles"} className={buttonClass({ variant: "dark" })}>Shop now</Link>
          <Link href="/store" className="flex items-center text-sm font-medium text-gold-dark hover:underline">Visit our store <ChevronRight size={16} /></Link>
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
          <Link href="/category/mobiles?condition=used" className="group flex flex-col items-center gap-2 text-center">
            <span className="flex aspect-square w-full max-w-24 items-center justify-center rounded-2xl bg-surface text-ink transition-colors group-hover:bg-gold-soft group-hover:text-gold-dark">
              <CategoryIcon icon="refurbished" size={30} />
            </span>
            <span className="text-xs font-medium md:text-sm">Used Phones</span>
          </Link>
        </div>
      </section>

      {catalog.length === 0 ? (
        <section className="rounded-3xl border border-line p-10 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">New stock is being added</h2>
          <p className="mt-2 text-muted">Ask us for any phone — we&apos;ll tell you the price and availability right away.</p>
          <a href={waLink("Hi Anmol Mobile, I want to ask about a phone.")} className={`mt-6 ${buttonClass()}`}>Ask on WhatsApp</a>
        </section>
      ) : (
        <>
          <Section id="featured" title="Featured" href="/category/mobiles" products={catalog.filter((p) => p.featured)} />
          <Section id="deals" title="Today's deals" href="/deals" products={catalog.filter(isDeal)} />
          <Section id="new" title="New arrivals" href="/category/mobiles?sort=newest" products={catalog.filter((p) => p.condition === "new")} />
          <Section id="used" title="Used phones" href="/category/mobiles?condition=used" products={catalog.filter((p) => p.condition === "used")} />
        </>
      )}
    </div>
  );
}
