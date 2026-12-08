import { Suspense } from "react";
import { ListingSkeleton, ProductListing } from "@/components/product-listing";
import { getCatalog, one, parseFilters } from "@/lib/catalog";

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
      <h1 className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">{q ? <>Results for &ldquo;{q}&rdquo;</> : "All products"}</h1>
      <ProductListing basePath="/search" filters={{ ...parseFilters(sp), q }} products={catalog} />
    </>
  );
}
