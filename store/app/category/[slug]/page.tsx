import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ListingSkeleton, ProductListing } from "@/components/product-listing";
import { getCatalog, getCategories, one } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  return { title: cat?.name ?? "Category" };
}

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight md:text-4xl">{cat.name}</h1>
      <Suspense fallback={<ListingSkeleton />}>
        <Results slug={slug} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ slug, searchParams }: { slug: string; searchParams: PageProps<"/category/[slug]">["searchParams"] }) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  const filters = { brand: one(sp.brand), condition: one(sp.condition), sort: one(sp.sort) };
  return <ProductListing basePath={`/category/${slug}`} filters={filters} products={catalog.filter((p) => p.category?.slug === slug)} />;
}
