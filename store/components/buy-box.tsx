"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import type { Product } from "@/lib/types";
import { discountPercent, formatPKR, saleEndDate } from "@/lib/format";
import { waLink } from "@/lib/shop";
import { Price } from "./price";
import { useStore } from "./store-provider";
import { AddToCartButton, WishlistButton } from "./store-buttons";
import { Button } from "./ui/button";
import { variantLabel } from "./variant-label";

export function BuyBox({ product }: { product: Product }) {
  return product.onCall ? <AskPrice product={product} /> : <PricedBuyBox product={product} />;
}

// No price set yet: no cart, ask on WhatsApp or visit the shop.
function AskPrice({ product }: { product: Product }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-3xl font-bold tracking-tight">Price on call</p>
        <p className="mt-1 text-sm text-muted">Message us for today&apos;s price and availability.</p>
      </div>
      <a href={waLink(`Hi Anmol Mobile, what is the price of ${product.name}? Is it available?`)}
        className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] font-semibold text-white hover:bg-[#1fb857]">
        <MessageCircle size={18} aria-hidden /> Ask price on WhatsApp
      </a>
    </div>
  );
}

function PricedBuyBox({ product }: { product: Product }) {
  const [v, setV] = useState(product.variants[0]);
  const { add } = useStore();
  const router = useRouter();
  const label = variantLabel(v);
  const out = v.stock === 0;
  const off = discountPercent(v.price, v.old_price);
  const item = { variantId: v.id, slug: product.slug, name: product.name, label, price: v.price, image: product.image };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <Price price={v.price} oldPrice={v.old_price} size="lg" />
          {off > 0 && <span className="rounded-md bg-sale px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>}
        </div>
        {off > 0 && v.sale_ends && (
          <p className="mt-1 text-sm font-medium text-sale">
            Sale ends {saleEndDate(v.sale_ends, true)}
          </p>
        )}
        <p className={`mt-1 text-sm ${out ? "text-sale" : "text-success"}`}>
          {out ? "Out of stock" : v.stock !== null && v.stock <= 3 ? `Only ${v.stock} left` : "In stock"}
        </p>
      </div>

      {product.variants.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Choose option</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((x) => (
              <button
                key={x.id} type="button" onClick={() => setV(x)} aria-pressed={x.id === v.id}
                className={`rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${x.id === v.id ? "border-brand bg-brand-soft ring-1 ring-brand" : "border-line hover:border-muted"} ${x.stock === 0 ? "opacity-50" : ""}`}
              >
                <span className="block font-medium">{variantLabel(x)}</span>
                <span className="text-xs text-muted">{formatPKR(x.price)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex gap-2">
        <Button size="lg" className="flex-1" disabled={out} onClick={() => { add(item); router.push("/checkout"); }}>
          Buy now
        </Button>
        <AddToCartButton item={item} disabled={out} size="lg" variant="outline" className="flex-1" />
        <WishlistButton item={{ slug: product.slug, name: product.name, price: v.price, image: product.image }} className="h-12 w-12 border border-line" />
      </div>

      <a
        href={waLink(`Hi Anmol Mobile, is ${product.name}${label ? ` (${label})` : ""} available?`)}
        className="flex items-center justify-center gap-2 rounded-full bg-[#25D366]/10 py-3 text-sm font-medium text-[#128C7E] hover:bg-[#25D366]/20"
      >
        <MessageCircle size={18} /> Ask on WhatsApp
      </a>
    </div>
  );
}
