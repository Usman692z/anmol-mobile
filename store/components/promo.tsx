import Link from "next/link";
import { Smartphone } from "lucide-react";
import type { Banner, Product } from "@/lib/types";
import { cheapest } from "@/lib/catalog";
import { formatPKR, saleEndDate } from "@/lib/format";

const until = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// Wide promo card: text left, product art right, offer date at the bottom.
export function PromoBanner({ banner }: { banner: Banner }) {
  return (
    <Link href={banner.link ?? "/deals"}
      className="relative grid h-full min-h-48 w-full grid-cols-[1.2fr_1fr] items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-gold-soft to-[#f3e3b8] p-6 md:w-full md:p-10">
      <div className="space-y-2">
        {banner.tag && <span className="inline-block rounded-md bg-sale px-2.5 py-1 text-sm font-bold text-white">{banner.tag}</span>}
        <h2 className="text-2xl font-bold leading-tight tracking-tight md:text-4xl">{banner.title}</h2>
        {banner.subtitle && <p className="text-sm text-ink/70 md:text-lg">{banner.subtitle}</p>}
        {banner.ends_at && <p className="pt-2 text-xs text-ink/60">*Offer valid until {until(banner.ends_at)}</p>}
      </div>
      {(banner.image_url || banner.mobile_image_url) && (
        <picture>
          {banner.mobile_image_url && <source media="(max-width: 767px)" srcSet={banner.mobile_image_url} />}
          <img src={banner.image_url || banner.mobile_image_url!} alt="" className="max-h-44 w-full object-contain md:max-h-64" />
        </picture>
      )}
    </Link>
  );
}

// Deal tile: name, spec line, photo, big sale price with the old price struck through.
export function DealTile({ product }: { product: Product }) {
  // show the cheapest option that is actually on sale
  const onSale = product.variants.filter((x) => x.old_price && x.old_price > x.price);
  const v = onSale.length ? onSale.reduce((a, b) => (b.price < a.price ? b : a)) : cheapest(product);
  const spec = [v.storage, v.ram && `${v.ram} RAM`].filter(Boolean).join(" | ");
  const save = v.old_price && v.old_price > v.price ? v.old_price - v.price : 0;
  return (
    <Link href={`/product/${product.slug}`}
      className="group flex flex-col items-center rounded-3xl bg-gradient-to-b from-gold-soft to-white p-4 text-center ring-1 ring-gold/20 transition hover:ring-gold md:p-6">
      <h3 className="line-clamp-2 text-base font-bold leading-snug tracking-tight md:text-xl">{product.name}</h3>
      {spec && <p className="mt-1 text-sm font-medium text-ink/70">{spec}</p>}
      <div className="my-4 flex aspect-square w-full items-center justify-center">
        {product.image
          // eslint-disable-next-line @next/next/no-img-element -- product photos come from Supabase Storage
          ? <img src={product.image} alt="" loading="lazy" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" />
          : <Smartphone size={64} strokeWidth={1} className="text-black/15" aria-hidden />}
      </div>
      <p className="flex flex-wrap items-baseline justify-center gap-x-2">
        <span className={`whitespace-nowrap text-xl font-extrabold tracking-tight md:text-3xl ${save ? "text-sale" : ""}`}>{formatPKR(v.price)}</span>
        {save > 0 && <span className="text-sm font-semibold text-ink/50 line-through">{formatPKR(v.old_price!)}</span>}
      </p>
      {save > 0 && <p className="mt-1 rounded-full bg-sale/10 px-3 py-0.5 text-xs font-semibold text-sale">Save {formatPKR(save)}</p>}
      {save > 0 && v.sale_ends && <p className="mt-1 text-xs font-medium text-ink/60">Sale ends {saleEndDate(v.sale_ends)}</p>}
    </Link>
  );
}
