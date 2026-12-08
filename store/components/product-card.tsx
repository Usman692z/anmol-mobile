import Link from "next/link";
import { Smartphone } from "lucide-react";
import type { Product } from "@/lib/types";
import { discountPercent } from "@/lib/format";
import { cheapest, inStock } from "@/lib/catalog";
import { Price } from "./price";
import { AddToCartButton, WishlistButton } from "./store-buttons";
import { variantLabel } from "./variant-label";

export const conditionLabel = { new: "New", used: "Used", open_box: "Open box" } as const;

export function ProductCard({ product }: { product: Product }) {
  const v = cheapest(product);
  const off = discountPercent(v.price, v.old_price);
  const href = `/product/${product.slug}`;
  const many = product.variants.length > 1;

  return (
    <article className="group relative flex flex-col">
      <Link href={href} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-surface">
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- product photos come from Supabase Storage at any size
          <img src={product.image} alt={product.name} loading="lazy" className="h-full w-full object-contain p-6 transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <Smartphone size={56} strokeWidth={1} className="text-black/15" aria-hidden />
        )}
        <span className="absolute left-3 top-3 flex gap-1.5">
          {off > 0 && <span className="rounded-full bg-sale px-2 py-0.5 text-xs font-semibold text-white">-{off}%</span>}
          {product.condition !== "new" && (
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-ink">{conditionLabel[product.condition]}</span>
          )}
        </span>
      </Link>
      <WishlistButton className="absolute right-1 top-1" item={{ slug: product.slug, name: product.name, price: v.price, image: product.image }} />

      <div className="flex flex-1 flex-col gap-1 px-1 pt-3">
        <Link href={href} className="line-clamp-2 text-[15px] font-medium leading-snug hover:text-gold-dark">{product.name}</Link>
        {v.storage && <span className="text-sm text-muted">{many ? `${product.variants.length} options` : variantLabel(v)}</span>}
        <div className="mt-auto pt-2">
          <Price price={v.price} oldPrice={v.old_price} from={many} />
        </div>
        {many ? (
          <Link href={href} className="mt-3 inline-flex h-9 items-center justify-center rounded-full border border-line text-sm font-medium hover:border-ink">
            Choose options
          </Link>
        ) : (
          <AddToCartButton
            className="mt-3 w-full" disabled={!inStock(product)}
            item={{ variantId: v.id, slug: product.slug, name: product.name, label: variantLabel(v), price: v.price, image: product.image }}
          />
        )}
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
