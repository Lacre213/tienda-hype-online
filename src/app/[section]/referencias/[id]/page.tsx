import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getReference } from "@/lib/data";
import { publicImage } from "@/lib/format";
import type { Section } from "@/lib/types";
import Gallery from "@/components/shop/Gallery";
import Icon from "@/components/ui/Icon";
import EventPing from "@/components/shop/EventPing";
import { REFERENCES_MESSAGE } from "@/lib/constants";

type P = { params: Promise<{ section: string; id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { section, id } = await params;
  const r = await getReference(section as Section, id);
  if (!r) return { title: "Referencia" };
  const img = publicImage("referencias", r.reference_images?.[0]?.path);
  return { title: `${r.name} · Referencia`, openGraph: { images: img ? [{ url: img }] : undefined } };
}

export default async function ReferenceDetail({ params }: P) {
  const { section, id } = await params;
  const r = await getReference(section as Section, id);
  if (!r) notFound();
  const cat = (await getCategories()).find((c) => c.id === r.category_id);
  const images = (r.reference_images ?? []).map((i) => ({
    full: publicImage("referencias", i.path)!,
    thumb: publicImage("referencias", i.thumb_path ?? i.path)!,
  }));
  const similarHref = `/${section}/buscar-por-foto?${new URLSearchParams({
    ...(cat ? { categoria: cat.slug } : {}),
    ...(r.brand ? { marca: r.brand } : {}),
    ...(r.model ? { modelo: r.model } : {}),
  }).toString()}`;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4">
      <EventPing type="vista_referencia" section={r.section} category={r.category_id} />
      <Link href={`/${section}/referencias`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <Icon name="back" size={16} /> Referencias
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <Gallery images={images} alt={r.name} />
        <div>
          <span className="inline-block rounded-ui bg-surface-2 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-muted">
            Producto entregado anteriormente · No disponible para compra directa
          </span>
          {r.brand && <p className="mt-4 text-sm font-bold uppercase tracking-widest text-muted">{r.brand}</p>}
          <h1 className="font-display mt-1 text-3xl sm:text-5xl">{r.name}</h1>
          {r.model && <p className="mt-1 text-sm text-muted">Modelo: {r.model}</p>}
          {cat && <p className="mt-1 text-sm text-muted">Categoría: {cat.name}</p>}
          {r.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-muted">{r.description}</p>}
          <p className="mt-6 text-sm text-muted">{REFERENCES_MESSAGE}</p>
          <Link href={similarHref} className="btn btn-primary mt-5 w-full sm:w-auto">
            <Icon name="camera" size={20} /> QUIERO UNO SIMILAR
          </Link>
        </div>
      </div>
    </div>
  );
}
