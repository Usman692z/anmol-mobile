import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Smartphone, Store, Truck } from "lucide-react";
import { BuyBox } from "@/components/buy-box";
import { conditionLabel, ProductGrid } from "@/components/product-card";
import { cheapest, getCatalog } from "@/lib/catalog";
import { SHOP } from "@/lib/shop";
import { TrackView } from "@/components/recently-viewed";

const find = async (slug: string) => (await getCatalog()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: PageProps<"/product/[slug]">) {
  const p = await find((await params).slug);
  if (!p) return { title: "Product not found" };
  return {
    title: p.name,
    description: `${p.name} — ${conditionLabel[p.condition]}, from Rs ${cheapest(p).price.toLocaleString("en-PK")}. Cash on Delivery all over Pakistan.`,
    openGraph: p.image ? { images: [p.image] } : undefined,
  };
}

export async function generateStaticParams() {
  return (await getCatalog()).map((p) => ({ slug: p.slug }));
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const p = catalog.find((x) => x.slug === slug);
  if (!p) notFound();
  const related = catalog.filter((x) => x.id !== p.id && x.category?.slug === p.category?.slug && (x.brandSlug === p.brandSlug || x.condition === p.condition)).slice(0, 4);
  const specs = Object.entries(p.specs);

  // Google product rich result
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, image: p.images.map((i) => i.url),
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    offers: p.variants.map((v) => ({
      "@type": "Offer", priceCurrency: "PKR", price: v.price,
      availability: v.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: p.condition === "new" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <TrackView item={{ slug: p.slug, name: p.name, price: cheapest(p).price, image: p.image }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Home</Link><ChevronRight size={14} />
        {p.category && <><Link href={`/category/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link><ChevronRight size={14} /></>}
        <span className="truncate text-ink">{p.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-3">
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl bg-surface">
            {p.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- photos from Supabase Storage
              <img src={p.image} alt={p.name} className="h-full w-full object-contain p-10" />
            ) : (
              <Smartphone size={120} strokeWidth={0.75} className="text-black/15" aria-hidden />
            )}
          </div>
          {p.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {p.images.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element -- thumbnails
                <img key={img.url} src={img.url} alt={img.alt ?? p.name} className="h-20 w-20 shrink-0 rounded-xl bg-surface object-contain p-2" />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-sm text-muted">{[p.brand, conditionLabel[p.condition]].filter(Boolean).join(" · ")}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">{p.name}</h1>
          </div>
          <BuyBox product={p} />
          <ul className="space-y-3 rounded-2xl bg-surface p-5 text-sm">
            <li className="flex gap-3"><Truck size={20} className="shrink-0 text-brand" strokeWidth={1.5} /> Delivery all over Pakistan · Cash on Delivery</li>
            <li className="flex gap-3"><ShieldCheck size={20} className="shrink-0 text-brand" strokeWidth={1.5} /> {p.warranty ?? "Ask us about warranty for this phone"}</li>
            <li className="flex gap-3"><Store size={20} className="shrink-0 text-brand" strokeWidth={1.5} /> <span>Or pick up from our shop: {SHOP.address} — <Link href="/store" className="text-brand hover:underline">directions</Link></span></li>
          </ul>
        </div>
      </div>

      {(specs.length > 0 || p.description) && (
        <section className="mt-16 grid gap-10 md:grid-cols-2" aria-labelledby="specs">
          {specs.length > 0 && (
            <div>
              <h2 id="specs" className="mb-4 text-2xl font-semibold tracking-tight">Specifications</h2>
              <dl className="divide-y divide-line rounded-2xl border border-line">
                {specs.map(([k, val]) => (
                  <div key={k} className="grid grid-cols-3 gap-4 px-5 py-3 text-sm">
                    <dt className="text-muted">{k}</dt><dd className="col-span-2 font-medium">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {p.description && (
            <div>
              <h2 className="mb-4 text-2xl font-semibold tracking-tight">About this phone</h2>
              <p className="whitespace-pre-line leading-relaxed text-muted">{p.description}</p>
            </div>
          )}
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-16" aria-labelledby="related">
          <h2 id="related" className="mb-5 text-2xl font-semibold tracking-tight">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
