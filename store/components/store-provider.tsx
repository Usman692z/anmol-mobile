"use client";
import { createContext, use, useEffect, useState, type ReactNode } from "react";

export type CartItem = { variantId: number; slug: string; name: string; label: string | null; price: number; image: string | null; qty: number };
export type WishItem = { slug: string; name: string; price: number; image: string | null };

type Store = {
  cart: CartItem[];
  wishlist: WishItem[];
  ready: boolean; // false until localStorage is read (avoids flashing "empty")
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
  toggleWish: (item: WishItem) => void;
};

const Ctx = createContext<Store | null>(null);
const MAX_QTY = 5; // matches shop.place_order
const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, n));

function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
      if (saved) setValue(JSON.parse(saved));
    } catch {}
    setReady(true);
  }, [key]);
  useEffect(() => {
    if (ready) localStorage.setItem(key, JSON.stringify(value));
  }, [key, value, ready]);
  return [value, setValue, ready] as const;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart, cartReady] = usePersisted<CartItem[]>("anmol-cart", []);
  const [wishlist, setWishlist, wishReady] = usePersisted<WishItem[]>("anmol-wishlist", []);

  const store: Store = {
    cart,
    wishlist,
    ready: cartReady && wishReady,
    add: (item, qty = 1) =>
      setCart((c) => {
        const hit = c.find((x) => x.variantId === item.variantId);
        return hit
          ? c.map((x) => (x === hit ? { ...x, ...item, qty: clamp(x.qty + qty) } : x))
          : [...c, { ...item, qty: clamp(qty) }];
      }),
    setQty: (id, qty) => setCart((c) => c.map((x) => (x.variantId === id ? { ...x, qty: clamp(qty) } : x))),
    remove: (id) => setCart((c) => c.filter((x) => x.variantId !== id)),
    clear: () => setCart([]),
    toggleWish: (item) =>
      setWishlist((w) => (w.some((x) => x.slug === item.slug) ? w.filter((x) => x.slug !== item.slug) : [...w, item])),
  };
  return <Ctx value={store}>{children}</Ctx>;
}

export function useStore() {
  const s = use(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
