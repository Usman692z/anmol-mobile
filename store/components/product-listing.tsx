import Link from "next/link";
import { filterProducts, type Filters } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { ProductGrid } from "./product-card";

const sorts = [["", "Recommended"], ["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];
const conditions = [["", "All"], ["new", "New"], ["used", "Used"], ["open_box", "Open box"]];

// Filters are plain links (work without JS, shareable URLs)
export function ProductListing({ products, filters, basePath }: { products: Product[]; filters: Filters; basePath: string }) {
  const href = (patch: Partial<Filters>) => {
    const qs = new URLSearchParams(Object.entries({ ...filters, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `${basePath}${qs.size ? `?${qs}` : ""}`;
  };
  const brands = [...new Map(products.filter((p) => p.brandSlug).map((p) => [p.brandSlug!, p.brand!])).entries()];
  const shown = filterProducts(products, filters);
  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors ${active ? "bg-ink text-white" : "bg-surface text-ink hover:bg-line"}`;

  return (
    <>
      <div className="mb-8 space-y-3">
        {brands.length > 1 && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Brand">
            <Link href={href({ brand: undefined })} className={chip(!filters.brand)}>All brands</Link>
            {brands.map(([slug, name]) => (
              <Link key={slug} href={href({ brand: slug })} className={chip(filters.brand === slug)}>{name}</Link>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" aria-label="Condition">
            {conditions.map(([v, label]) => (
              <Link key={v} href={href({ condition: v || undefined })} className={chip((filters.condition ?? "") === v)}>{label}</Link>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">{shown.length} products ·</span>
            <div className="flex gap-1" aria-label="Sort">
              {sorts.map(([v, label]) => (
                <Link key={v} href={href({ sort: v || undefined })}
                  className={`rounded-full px-2.5 py-1 ${(filters.sort ?? "") === v ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
      {shown.length ? (
        <ProductGrid products={shown} />
      ) : (
        <p className="rounded-2xl bg-surface p-10 text-center text-muted">No products match. Try another filter.</p>
      )}
    </>
  );
}

export function ListingSkeleton() {
  return (
    <div className="grid animate-pulse grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4" aria-busy>
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-square rounded-2xl bg-surface" />)}
    </div>
  );
}
