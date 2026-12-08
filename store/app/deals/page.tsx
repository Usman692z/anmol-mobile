import { Suspense } from "react";
import { ListingSkeleton, ProductListing } from "@/components/product-listing";
import { getCatalog, isDeal, one } from "@/lib/catalog";

export const metadata = { title: "Deals" };

export default function DealsPage({ searchParams }: PageProps<"/deals">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight md:text-4xl">Deals</h1>
      <Suspense fallback={<ListingSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/deals">["searchParams"] }) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  return <ProductListing basePath="/deals" filters={{ brand: one(sp.brand), condition: one(sp.condition), sort: one(sp.sort) }} products={catalog.filter(isDeal)} />;
}
