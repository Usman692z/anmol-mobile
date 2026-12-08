import { filterProducts, ptaOf, warrantyOf, type Filters } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { FilterShell, type FilterOptions } from "./filter-shell";
import { ProductGrid } from "./product-card";

// "8GB" / "1TB" → GB number, for sorting option lists
const gb = (s: string) => parseFloat(s) * (/tb/i.test(s) ? 1024 : 1) || 0;
const uniq = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort((a, b) => gb(a) - gb(b));

// Options come from the products in this listing, so no filter ever leads to an empty dead end on its own.
function optionsFor(products: Product[]): FilterOptions {
  const vs = products.flatMap((p) => p.variants);
  return {
    brands: [...new Map(products.filter((p) => p.brandSlug).map((p) => [p.brandSlug!, p.brand!])).entries()],
    ram: uniq(vs.map((v) => v.ram)),
    storage: uniq(vs.map((v) => v.storage)),
    conditions: ["new", "used", "open_box"].filter((c) => products.some((p) => p.condition === c)),
    pta: products.some((p) => ptaOf(p)),
    warranty: ["official", "shop"].filter((w) => products.some((p) => warrantyOf(p) === w)),
  };
}

export function ProductListing({ products, filters, basePath }: { products: Product[]; filters: Filters; basePath: string }) {
  const shown = filterProducts(products, filters);
  return (
    <FilterShell basePath={basePath} filters={filters} options={optionsFor(products)} count={shown.length}>
      {shown.length ? (
        <ProductGrid products={shown} />
      ) : (
        <p className="rounded-2xl bg-surface p-10 text-center text-muted">No products match these filters. Remove one to see more.</p>
      )}
    </FilterShell>
  );
}

export function ListingSkeleton() {
  return (
    <div className="grid animate-pulse grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" aria-busy>
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[3/5] rounded-2xl bg-surface" />)}
    </div>
  );
}
