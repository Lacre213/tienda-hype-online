import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getInfoPage } from "@/lib/data";
import { dateShort } from "@/lib/format";
import EmptyState from "@/components/shop/EmptyState";
import { INFO_PAGE_SLUGS } from "@/lib/constants";

type P = { params: Promise<{ section: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const page = await getInfoPage(slug);
  return { title: page?.title ?? "Información" };
}

export default async function InfoPage({ params }: P) {
  const { section, slug } = await params;
  if (!INFO_PAGE_SLUGS.includes(slug)) notFound();
  const page = await getInfoPage(slug);
  if (!page) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-10">
        <EmptyState icon="tag" title="Información en preparación" text="Esta sección todavía no está publicada. Si tienes una duda, escríbenos." action={{ href: `/${section}/atencion`, label: "Atención al cliente" }} />
      </div>
    );
  }
  return (
    <article className="mx-auto max-w-2xl px-4 pt-8">
      <h1 className="font-display text-4xl sm:text-5xl">{page.title}</h1>
      <p className="mt-2 text-xs text-muted">Actualizado: {dateShort(page.updated_at)}</p>
      <div className="mt-6 whitespace-pre-line text-[15px] leading-relaxed">{page.content}</div>
    </article>
  );
}
