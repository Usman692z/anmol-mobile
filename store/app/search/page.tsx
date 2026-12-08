import { Suspense } from "react";
import { ListingSkeleton, ProductListing } from "@/components/product-listing";
import { getCatalog, one } from "@/lib/catalog";

export const metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Suspense fallback={<ListingSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  const q = one(sp.q)?.trim();
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">{q ? <>Results for &ldquo;{q}&rdquo;</> : "All products"}</h1>
      <ProductListing basePath="/search" filters={{ q, brand: one(sp.brand), condition: one(sp.condition), sort: one(sp.sort) }} products={catalog} />
    </>
  );
}
