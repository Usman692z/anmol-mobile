import Link from "next/link";
import { Heart, Smartphone } from "lucide-react";
import type { Product } from "@/lib/types";
import { discountPercent } from "@/lib/format";
import { Price } from "./price";
import { Button } from "./ui/button";

const conditionLabel = { new: "New", used: "Used", open_box: "Open box" } as const;

export function ProductCard({ product }: { product: Product }) {
  // card shows the cheapest variant ("From" price)
  const v = product.variants.reduce((a, b) => (b.price < a.price ? b : a));
  const off = discountPercent(v.price, v.old_price);
  const outOfStock = product.variants.every((x) => x.stock === 0);
  const href = `/product/${product.slug}`;

  return (
    <article className="group relative flex flex-col">
      <Link href={href} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-surface">
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- switch to next/image once storage domain is configured (Phase 1)
          <img src={product.image} alt={product.name} className="h-full w-full object-contain p-6 transition-transform duration-300 group-hover:scale-[1.03]" />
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
      <button aria-label={`Save ${product.name} to wishlist`} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-sale">
        <Heart size={20} strokeWidth={1.75} />
      </button>

      <div className="flex flex-1 flex-col gap-1 px-1 pt-3">
        <Link href={href} className="line-clamp-2 text-[15px] font-medium leading-snug hover:text-gold-dark">
          {product.name}
        </Link>
        {v.storage && <span className="text-sm text-muted">{v.storage}</span>}
        <div className="mt-auto pt-2">
          <Price price={v.price} oldPrice={v.old_price} from={product.variants.length > 1} />
        </div>
        <Button variant="outline" size="sm" className="mt-3 w-full" disabled={outOfStock}>
          {outOfStock ? "Out of stock" : "Add to Cart"}
        </Button>
      </div>
    </article>
  );
}
