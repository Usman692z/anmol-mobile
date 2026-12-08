import { CartView } from "./cart-view";
import { getCatalog } from "@/lib/catalog";

export const metadata = { title: "Cart" };

export default async function CartPage() {
  // live prices/stock so the cart never shows a stale price
  const live: Record<number, { price: number; stock: number | null }> = {};
  for (const p of await getCatalog()) for (const v of p.variants) live[v.id] = { price: v.price, stock: v.stock };
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">Your cart</h1>
      <CartView live={live} />
    </div>
  );
}
