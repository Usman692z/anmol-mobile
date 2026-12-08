import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { getCategories } from "@/lib/catalog";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const categories = await getCategories();
  const rows = [...categories.map((c) => ({ href: `/category/${c.slug}`, name: c.name, icon: c.icon })),
    { href: "/category/mobiles?condition=used", name: "Used Phones", icon: "refurbished" },
    { href: "/deals", name: "Deals", icon: null }];
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">Categories</h1>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
        {rows.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className="flex items-center gap-4 px-4 py-4 hover:bg-line/50">
              <CategoryIcon icon={r.icon} size={24} />
              <span className="flex-1 font-medium">{r.name}</span>
              <ChevronRight size={18} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
