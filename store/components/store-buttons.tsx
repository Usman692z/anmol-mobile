"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Heart, ShoppingCart } from "lucide-react";
import { useStore, type CartItem, type WishItem } from "./store-provider";
import { Button } from "./ui/button";

export function AddToCartButton({ item, disabled, className = "", size = "sm", variant = "outline" }: {
  item: Omit<CartItem, "qty">; disabled?: boolean; className?: string;
  size?: "sm" | "md" | "lg"; variant?: "primary" | "dark" | "outline";
}) {
  const { add } = useStore();
  const [added, setAdded] = useState(false);
  return (
    <Button
      variant={variant} size={size} className={className} disabled={disabled}
      onClick={() => { add(item); setAdded(true); setTimeout(() => setAdded(false), 1500); }}
    >
      {disabled ? "Out of stock" : added ? <><Check size={16} /> Added</> : "Add to Cart"}
    </Button>
  );
}

export function WishlistButton({ item, className = "" }: { item: WishItem; className?: string }) {
  const { wishlist, toggleWish } = useStore();
  const on = wishlist.some((w) => w.slug === item.slug);
  return (
    <button
      type="button" aria-pressed={on} aria-label={on ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
      onClick={() => toggleWish(item)}
      className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${on ? "text-sale" : "text-muted hover:text-sale"} ${className}`}
    >
      <Heart size={20} strokeWidth={1.75} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

export function CartLink({ className = "", withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { cart } = useStore();
  const count = cart.reduce((n, x) => n + x.qty, 0);
  return (
    <Link href="/cart" aria-label={`Cart, ${count} items`} className={`relative ${className}`}>
      <ShoppingCart size={withLabel ? 20 : 21} strokeWidth={1.75} />
      {count > 0 && (
        <span key={count} className="pop absolute -right-0.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-sale px-1 text-[10px] font-semibold text-white">
          {count}
        </span>
      )}
      {withLabel && "Cart"}
    </Link>
  );
}
