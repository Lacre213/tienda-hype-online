import Link from "next/link";
import type { Category, Product, Section } from "@/lib/types";
import { ProductGrid } from "./ProductCard";
import PhotoSearchCTA from "./PhotoSearchCTA";
import EmptyState from "./EmptyState";
import Icon from "@/components/ui/Icon";

export default function CatalogView({
  section,
  title,
  categories,
  products,
  activeSlug,
  q,
}: {
  section: Section;
  title: string;
  categories: Category[];
  products: Product[];
  activeSlug?: string;
  q?: string;
}) {
  const base = `/${section}/catalogo`;
  const action = activeSlug ? `${base}/${activeSlug}` : base;
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6">
      <h1 className="font-display text-4xl sm:text-6xl">{title}</h1>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <Link href={base} className="chip shrink-0" aria-pressed={!activeSlug}>Todo</Link>
          {categories.map((c) => (
            <Link key={c.id} href={`${base}/${c.slug}`} className="chip shrink-0" aria-pressed={activeSlug === c.slug}>
              {c.name}
            </Link>
          ))}
        </div>
        <form action={action} className="relative sm:ml-auto sm:w-72" role="search">
          <label htmlFor="q" className="sr-only">Buscar en el catálogo</label>
          <input id="q" name="q" defaultValue={q} placeholder="Buscar marca o modelo" className="field pr-11" />
          <button className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center text-muted" aria-label="Buscar">
            <Icon name="search" size={20} />
          </button>
        </form>
      </div>

      <div className="mt-5">
        <PhotoSearchCTA section={section} category={activeSlug} compact />
      </div>

      <div className="mt-8">
        {products.length ? (
          <ProductGrid products={products} />
        ) : (
          <EmptyState
            icon="search"
            title={q ? `No encontramos "${q}" en el catálogo` : "Todavía no hay productos aquí"}
            text="Envíanos una fotografía de lo que buscas y te ayudamos a localizarlo."
            action={{ href: `/${section}/buscar-por-foto${activeSlug ? `?categoria=${activeSlug}` : ""}`, label: "Buscar por fotografía" }}
          />
        )}
      </div>
    </div>
  );
}
