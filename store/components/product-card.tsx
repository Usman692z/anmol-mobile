import Link from "next/link";
import { Heart, Smartphone } from "lucide-react";
import type { Product } from "@/lib/types";
import { discountPercent } from "@/lib/format";
import { Price } from "./price";
import { Button } from "./ui/button";

const conditionLabel = { new: "New", used: "Used", open_box: "Open box" } as const;

export function ProductCard({ product }: { product: Product }) {
  // card shows the cheapest variant ("from" price)
  const v = product.variants.reduce((a, b) => (b.price < a.price ? b : a));
  const off = discountPercent(v.price, v.old_price);
  const outOfStock = product.variants.every((x) => x.stock === 0);
  const href = `/product/${product.slug}`;

  return (
    <article className="group relative flex flex-col rounded-xl border border-line bg-white p-3 transition-shadow hover:shadow-lg">
      <div className="absolute left-3 top-3 z-10 flex flex-col gap-1">
        {off > 0 && <span className="rounded bg-sale px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>}
        {product.condition !== "new" && (
          <span className="rounded bg-ink px-2 py-0.5 text-xs font-semibold text-white">{conditionLabel[product.condition]}</span>
        )}
      </div>
      <button aria-label="Add to wishlist" className="absolute right-3 top-3 z-10 rounded-full bg-white p-1.5 text-muted shadow-sm hover:text-sale">
        <Heart size={18} />
      </button>

      <Link href={href} className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-surface">
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- switch to next/image once storage domain is configured (Phase 1)
          <img src={product.image} alt={product.name} className="h-full w-full object-contain p-4 transition-transform group-hover:scale-105" />
        ) : (
          <Smartphone size={64} strokeWidth={1} className="text-line" aria-hidden />
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col gap-1">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">{product.brand}</span>
        <Link href={href} className="line-clamp-2 min-h-10 text-sm font-medium leading-5 hover:text-gold-dark">
          {product.name}
          {v.storage && <span className="text-muted"> · {v.storage}</span>}
        </Link>
        <div className="mt-auto pt-2">
          {product.variants.length > 1 && <span className="text-xs text-muted">From</span>}
          <Price price={v.price} oldPrice={v.old_price} />
        </div>
        <Button className="mt-2 w-full" disabled={outOfStock}>
          {outOfStock ? "Out of stock" : "Add to Cart"}
        </Button>
      </div>
    </article>
  );
}
