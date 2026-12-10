import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ChevronRight, RotateCcw, ShieldCheck, Store } from "lucide-react";
import { BuyBox } from "@/components/buy-box";
import { conditionLabel, ProductRow, ptaStatus } from "@/components/product-card";
import { DeliveryEstimate } from "@/components/delivery-estimate";
import { Gallery } from "@/components/gallery";
import { PaymentMethods } from "@/components/payment-methods";
import { cheapest, getCatalog, getDeliveryRates } from "@/lib/catalog";
import { SHOP } from "@/lib/shop";
import { TrackView } from "@/components/recently-viewed";

const find = async (slug: string) => (await getCatalog()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: PageProps<"/product/[slug]">) {
  const p = await find((await params).slug);
  if (!p) return { title: "Product not found" };
  return {
    title: p.name,
    description: `${p.name} — ${conditionLabel[p.condition]}, ${p.onCall ? "price on call" : `from Rs. ${cheapest(p).price.toLocaleString("en-PK")}`}. Cash on Delivery all over Pakistan.`,
    openGraph: p.image ? { images: [p.image] } : undefined,
  };
}

export async function generateStaticParams() {
  const slugs = (await getCatalog()).map((p) => ({ slug: p.slug }));
  // Cache Components needs at least one; a fresh shop has no priced products yet (renders 404).
  return slugs.length ? slugs : [{ slug: "coming-soon" }];
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto grid max-w-7xl animate-pulse gap-8 px-4 py-6 md:grid-cols-2"><div className="aspect-square rounded-3xl bg-surface" /><div className="h-96 rounded-3xl bg-surface" /></div>}>
      <ProductBody params={params} />
    </Suspense>
  );
}

async function ProductBody({ params }: Pick<PageProps<"/product/[slug]">, "params">) {
  const { slug } = await params;
  const [catalog, rates] = await Promise.all([getCatalog(), getDeliveryRates()]);
  const p = catalog.find((x) => x.slug === slug);
  if (!p) notFound();
  const related = catalog.filter((x) => x.id !== p.id && x.category?.slug === p.category?.slug && (x.brandSlug === p.brandSlug || x.condition === p.condition)).slice(0, 10);
  const pta = ptaStatus(p);
  const specs = Object.entries(p.specs);

  // Google product rich result
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, image: p.images.map((i) => i.url),
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    offers: p.onCall ? undefined : p.variants.map((v) => ({
      "@type": "Offer", priceCurrency: "PKR", price: v.price,
      availability: v.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: p.condition === "new" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {!p.onCall && <TrackView item={{ slug: p.slug, name: p.name, price: cheapest(p).price, image: p.image }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Home</Link><ChevronRight size={14} />
        {p.category && <><Link href={`/category/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link><ChevronRight size={14} /></>}
        <span className="truncate text-ink">{p.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <Gallery images={p.images.length ? p.images : p.image ? [{ url: p.image, alt: p.name }] : []} name={p.name} />

        <div className="space-y-6">
          <div>
            <p className="text-sm font-semibold text-brand">{[p.brand, conditionLabel[p.condition]].filter(Boolean).join(" · ")}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-4xl">{p.name}</h1>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
              {pta && <span className={`flex items-center gap-1 rounded-md px-2 py-1 ${pta === "Non-PTA" ? "bg-surface text-muted" : "bg-success/10 text-success"}`}><BadgeCheck size={14} aria-hidden /> {pta}</span>}
              {p.warranty && <span className="flex items-center gap-1 rounded-md bg-gold-soft px-2 py-1 text-ink"><ShieldCheck size={14} aria-hidden /> {p.warranty}</span>}
            </div>
          </div>
          <BuyBox product={p} />
          <DeliveryEstimate rates={rates} />
          <div className="space-y-3 rounded-2xl bg-surface p-4 text-sm">
            <p className="font-semibold">Ways to pay</p>
            <PaymentMethods compact />
          </div>
          <ul className="space-y-3 text-sm">
            {!p.warranty && <li className="flex gap-3"><ShieldCheck size={20} className="shrink-0 text-brand" strokeWidth={1.5} /> Ask us about the warranty for this phone</li>}
            <li className="flex gap-3"><RotateCcw size={20} className="shrink-0 text-brand" strokeWidth={1.5} /> <span>Check your phone at delivery. <Link href="/policies/warranty-returns" className="text-brand hover:underline">Warranty & returns</Link></span></li>
            <li className="flex gap-3"><Store size={20} className="shrink-0 text-brand" strokeWidth={1.5} /> <span>Or pick up from our shop: {SHOP.address} — <Link href="/store" className="text-brand hover:underline">directions</Link></span></li>
          </ul>
        </div>
      </div>

      {(specs.length > 0 || p.description) && (
        <section className="mt-16 grid gap-10 md:grid-cols-2" aria-labelledby="specs">
          {specs.length > 0 && (
            <div>
              <h2 id="specs" className="mb-4 text-xl font-bold tracking-tight md:text-2xl">Specifications</h2>
              <dl className="divide-y divide-line rounded-2xl border border-line">
                {specs.map(([k, val]) => (
                  <div key={k} className="grid grid-cols-3 gap-4 px-5 py-3 text-sm odd:bg-surface">
                    <dt className="text-muted">{k}</dt><dd className="col-span-2 font-medium">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {p.description && (
            <div>
              <h2 className="mb-4 text-xl font-bold tracking-tight md:text-2xl">About this phone</h2>
              <p className="whitespace-pre-line leading-relaxed text-muted">{p.description}</p>
            </div>
          )}
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-16" aria-labelledby="related">
          <h2 id="related" className="mb-5 text-xl font-bold tracking-tight md:text-2xl">You may also like</h2>
          <ProductRow products={related} />
        </section>
      )}
    </div>
  );
}
