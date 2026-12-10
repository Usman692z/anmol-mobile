import Link from "next/link";
import { BadgeCheck, MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import type { Product } from "@/lib/types";
import { discountPercent, formatPKR, saleEndDate } from "@/lib/format";
import { cheapest, inStock, ptaOf } from "@/lib/catalog";
import { waLink } from "@/lib/shop";
import { AddToCartButton, WishlistButton } from "./store-buttons";
import { variantLabel } from "./variant-label";

export const conditionLabel = { new: "New", used: "Used", open_box: "Open box" } as const;

export const ptaStatus = (p: Product) => { const s = ptaOf(p); return s === "pta" ? "PTA Approved" : s === "non-pta" ? "Non-PTA" : null; };

export function ProductCard({ product }: { product: Product }) {
  if (product.onCall) return <OnCallCard product={product} />;
  const v = cheapest(product);
  const off = discountPercent(v.price, v.old_price);
  // the card shows the cheapest option; if only a dearer option is on sale, say which one
  const sale = off ? v : product.variants.find((x) => discountPercent(x.price, x.old_price) > 0);
  const saleNote = !sale ? null
    : sale === v ? (v.sale_ends ? `Sale ends ${saleEndDate(v.sale_ends)}` : null)
    : `Sale on ${variantLabel(sale)}${sale.sale_ends ? ` · ends ${saleEndDate(sale.sale_ends)}` : ""}`;
  const href = `/product/${product.slug}`;
  const many = product.variants.length > 1;
  const spec = [v.ram && `${v.ram} RAM`, v.storage].filter(Boolean).join(" | ");
  const colors = [...new Set(product.variants.map((x) => x.color).filter(Boolean))];
  const pta = ptaStatus(product);
  const available = inStock(product);

  return (
    <article className="reveal group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(36,35,41,0.04)] transition-[box-shadow,translate] duration-300 hover:-translate-y-1 hover:shadow-[0_12px_32px_-12px_rgba(36,35,41,0.18)]">
      <Link href={href} className="relative flex aspect-square items-center justify-center bg-white">
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- product photos come from Supabase Storage at any size
          <img src={product.image} alt={product.name} loading="lazy" className="h-full w-full object-contain p-5 transition-transform duration-300 group-hover:scale-[1.04]" />
        ) : (
          <Smartphone size={56} strokeWidth={1} className="text-black/15" aria-hidden />
        )}
        <span className="absolute left-3 top-3 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded-md bg-sale px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>}
          {product.condition !== "new" && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-medium text-white">{conditionLabel[product.condition]}</span>}
        </span>
      </Link>
      <WishlistButton className="absolute right-1 top-1" item={{ slug: product.slug, name: product.name, price: v.price, image: product.image }} />

      <div className="flex flex-1 flex-col gap-1.5 border-t border-line p-3 md:p-4">
        {pta && (
          <span className={`flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${pta === "Non-PTA" ? "bg-surface text-muted" : "bg-success/10 text-success"}`}>
            <BadgeCheck size={13} aria-hidden /> {pta}
          </span>
        )}
        <Link href={href} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-brand md:text-[15px]">{product.name}</Link>
        {spec && <span className="text-xs text-muted md:text-sm">{spec}{many && ` · ${product.variants.length} options`}</span>}
        {colors.length > 0 && <span className="line-clamp-1 text-xs text-muted">{colors.length === 1 ? colors[0] : `${colors.length} colours`}</span>}

        <div className="mt-auto pt-2">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className={`text-lg font-bold tracking-tight ${off ? "text-sale" : ""}`}>{many && <span className="text-xs font-normal text-muted">From </span>}{formatPKR(v.price)}</span>
            {off > 0 && <span className="text-xs text-muted line-through">{formatPKR(v.old_price!)}</span>}
          </p>
          {saleNote && <p className="mt-1 line-clamp-2 text-[11px] font-semibold text-sale">{saleNote}</p>}
          {product.warranty && <p className="mt-1 flex items-center gap-1 text-[11px] text-muted"><ShieldCheck size={12} aria-hidden /><span className="line-clamp-1">{product.warranty}</span></p>}
          <p className={`mt-1 text-[11px] font-medium ${available ? "text-success" : "text-sale"}`}>{available ? "In stock" : "Out of stock"}</p>
        </div>

        {many ? (
          <Link href={href} className="mt-2 inline-flex h-10 items-center justify-center rounded-full border border-brand text-sm font-semibold text-brand hover:bg-brand hover:text-white">
            Choose options
          </Link>
        ) : (
          <AddToCartButton
            className="mt-2 w-full" disabled={!available}
            item={{ variantId: v.id, slug: product.slug, name: product.name, label: variantLabel(v), price: v.price, image: product.image }}
          />
        )}
      </div>
    </article>
  );
}

// No price set yet: same card, with "Price on call" and a WhatsApp button instead of the cart.
function OnCallCard({ product }: { product: Product }) {
  const href = `/product/${product.slug}`;
  const pta = ptaStatus(product);
  return (
    <article className="reveal group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(36,35,41,0.04)] transition-[box-shadow,translate] duration-300 hover:-translate-y-1 hover:shadow-[0_12px_32px_-12px_rgba(36,35,41,0.18)]">
      <Link href={href} className="relative flex aspect-square items-center justify-center bg-white">
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- product photos come from Supabase Storage at any size
          <img src={product.image} alt={product.name} loading="lazy" className="h-full w-full object-contain p-5 transition-transform duration-300 group-hover:scale-[1.04]" />
        ) : (
          <Smartphone size={56} strokeWidth={1} className="text-black/15" aria-hidden />
        )}
        {product.condition !== "new" && <span className="absolute left-3 top-3 rounded-md bg-ink px-2 py-0.5 text-xs font-medium text-white">{conditionLabel[product.condition]}</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 border-t border-line p-3 md:p-4">
        {pta && (
          <span className={`flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${pta === "Non-PTA" ? "bg-surface text-muted" : "bg-success/10 text-success"}`}>
            <BadgeCheck size={13} aria-hidden /> {pta}
          </span>
        )}
        <Link href={href} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-brand md:text-[15px]">{product.name}</Link>
        <p className="mt-auto pt-2 text-lg font-bold tracking-tight">Price on call</p>
        <a href={waLink(`Hi Anmol Mobile, what is the price of ${product.name}?`)}
          className="mt-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#25D366]/10 text-sm font-semibold text-[#128C7E] hover:bg-[#25D366]/20">
          <MessageCircle size={16} aria-hidden /> Ask price
        </a>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}

// Horizontal scroller for home rows (snap, no scrollbar)
export function ProductRow({ products }: { products: Product[] }) {
  return (
    <div className="reveal no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-5">
      {products.map((p) => <div key={p.id} className="w-[46%] shrink-0 snap-start md:w-auto"><ProductCard product={p} /></div>)}
    </div>
  );
}
