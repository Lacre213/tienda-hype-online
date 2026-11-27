import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/data";
import type { Section } from "@/lib/types";
import CatalogView from "@/components/shop/CatalogView";

export const metadata: Metadata = { title: "Catálogo" };

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const section = (await params).section as Section;
  const { q } = await searchParams;
  const [categories, products] = await Promise.all([getCategories(), getProducts({ section, q })]);
  return <CatalogView section={section} title="Catálogo" categories={categories} products={products} q={q} />;
}
