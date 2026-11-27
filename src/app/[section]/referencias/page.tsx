import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getReferences } from "@/lib/data";
import type { Section } from "@/lib/types";
import ReferenceCard from "@/components/shop/ReferenceCard";
import EmptyState from "@/components/shop/EmptyState";
import Icon from "@/components/ui/Icon";
import { REFERENCES_MESSAGE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Referencias",
  description: "Productos que hemos conseguido y entregado anteriormente.",
};

export default async function ReferencesPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ categoria?: string }>;
}) {
  const section = (await params).section as Section;
  const { categoria } = await searchParams;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === categoria);
  const items = await getReferences(section, undefined, cat?.id);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6">
      <h1 className="font-display text-4xl sm:text-6xl">Referencias</h1>
      <p className="mt-3 max-w-2xl text-muted">{REFERENCES_MESSAGE}</p>
      <Link href={`/${section}/buscar-por-foto`} className="btn btn-primary mt-5">
        <Icon name="camera" size={20} /> QUIERO UNO SIMILAR
      </Link>

      <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto">
        <Link href={`/${section}/referencias`} className="chip shrink-0" aria-pressed={!cat}>Todo</Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/${section}/referencias?categoria=${c.slug}`} className="chip shrink-0" aria-pressed={cat?.id === c.id}>
            {c.name}
          </Link>
        ))}
      </div>

      <div className="mt-6">
        {items.length ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {items.map((r) => (
              <ReferenceCard key={r.id} item={r} />
            ))}
          </div>
        ) : (
          <EmptyState icon="image" title="Pronto publicaremos referencias" text="Mientras tanto, envíanos una foto de lo que buscas." action={{ href: `/${section}/buscar-por-foto`, label: "Buscar por fotografía" }} />
        )}
      </div>
    </div>
  );
}
