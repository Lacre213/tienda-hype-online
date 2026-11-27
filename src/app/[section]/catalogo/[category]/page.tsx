import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getProducts } from "@/lib/data";
import type { Section } from "@/lib/types";
import CatalogView from "@/components/shop/CatalogView";

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const cat = (await getCategories()).find((c) => c.slug === category);
  return { title: cat?.name ?? "Catálogo" };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string; category: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { section, category } = await params;
  const { q } = await searchParams;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === category);
  if (!cat) notFound();
  const products = await getProducts({ section: section as Section, categoryId: cat.id, q });
  return (
    <CatalogView
      section={section as Section}
      title={cat.name}
      categories={categories}
      products={products}
      activeSlug={cat.slug}
      q={q}
    />
  );
}
