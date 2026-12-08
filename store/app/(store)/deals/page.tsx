import { Suspense } from "react";
import { ListingSkeleton, ProductListing } from "@/components/product-listing";
import { getCatalog, isDeal, parseFilters } from "@/lib/catalog";

export const metadata = { title: "Deals" };

export default function DealsPage({ searchParams }: PageProps<"/deals">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">Deals</h1>
      <Suspense fallback={<ListingSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/deals">["searchParams"] }) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  return <ProductListing basePath="/deals" filters={parseFilters(sp)} products={catalog.filter(isDeal)} />;
}
