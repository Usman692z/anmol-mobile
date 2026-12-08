import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ListingSkeleton, ProductListing } from "@/components/product-listing";
import { getCatalog, getCategories, parseFilters } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  return { title: cat?.name ?? "Category" };
}

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export default function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
      <Suspense fallback={<ListingSkeleton />}>
        <Body params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Body({ params, searchParams }: Pick<PageProps<"/category/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link href="/" className="hover:text-ink">Home</Link> / <span className="text-ink">{cat.name}</span></nav>
      <h1 className="mb-5 text-2xl font-bold tracking-tight md:text-3xl">{cat.name}</h1>
      <Results slug={slug} searchParams={searchParams} />
    </>
  );
}

async function Results({ slug, searchParams }: { slug: string; searchParams: PageProps<"/category/[slug]">["searchParams"] }) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  return <ProductListing basePath={`/category/${slug}`} filters={parseFilters(sp)} products={catalog.filter((p) => p.category?.slug === slug)} />;
}
