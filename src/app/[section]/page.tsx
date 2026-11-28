import Link from "next/link";
import { getCategories, getReferences, getSettings, settingText } from "@/lib/data";
import type { Section } from "@/lib/types";
import HeroUpload from "@/components/shop/HeroUpload";
import ReferenceCard from "@/components/shop/ReferenceCard";
import EmptyState from "@/components/shop/EmptyState";

export default async function SectionHome({ params }: { params: Promise<{ section: string }> }) {
  const section = (await params).section as Section;
  const [settings, categories, refs] = await Promise.all([getSettings(), getCategories(), getReferences(section, 8)]);
  const howItWorks = settingText(settings, "home_how_it_works").trim();
  const men = section === "men";

  return (
    <div className="mx-auto max-w-7xl px-4">
      {/* Bloque principal: subir foto + cómo funciona el bajo pedido */}
      <section className="mt-4 grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,0.55fr)] sm:gap-4" aria-label="Buscar por foto">
        <HeroUpload section={section} className={men ? "men-option" : ""} />
        <div className={`card flex flex-col justify-center overflow-hidden p-4 sm:p-8 ${men ? "men-option" : "women-candy"}`}>
          <h1 className="font-display text-xl leading-tight sm:text-4xl">¿Cómo funciona el bajo pedido?</h1>
          <p className="mt-2 whitespace-pre-line text-sm text-muted sm:mt-4 sm:text-base">
            {howItWorks || "Sube la foto del producto que buscas y te enviamos opciones."}
          </p>
        </div>
        {/* Espacio libre para letras sobre el fondo */}
        <div className="hidden sm:block" aria-hidden />
      </section>

      {/* Categorías */}
      <section className="mt-6 sm:mt-10" aria-label="Categorías">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/${section}/catalogo/${c.slug}`}
              className={`card flex min-h-24 items-end p-3 transition-colors hover:border-accent sm:min-h-32 sm:p-5 ${men ? "men-option" : ""}`}
            >
              <span className="font-display min-w-0 break-words text-lg leading-tight sm:text-2xl">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Envíos realizados / evidencias de venta */}
      <section className="mt-12">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Envíos realizados</h2>
            <p className="mt-1 text-sm text-muted">Pedidos que hemos conseguido y entregado.</p>
          </div>
          {refs.length > 0 && (
            <Link href={`/${section}/referencias`} className="shrink-0 text-sm font-bold underline underline-offset-4">Ver todos</Link>
          )}
        </div>
        {refs.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {refs.map((r) => (
              <ReferenceCard key={r.id} item={r} />
            ))}
          </div>
        ) : (
          <EmptyState className={men ? "men-option" : ""} icon="box" title="Muy pronto" text="Aquí publicaremos las fotos de los pedidos que entreguemos." />
        )}
      </section>
    </div>
  );
}
