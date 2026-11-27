import Link from "next/link";
import { getCategories, getProducts, getReferences, getSettings, settingText } from "@/lib/data";
import type { Section } from "@/lib/types";
import { ProductGrid } from "@/components/shop/ProductCard";
import PhotoSearchCTA from "@/components/shop/PhotoSearchCTA";
import ReferenceCard from "@/components/shop/ReferenceCard";
import EmptyState from "@/components/shop/EmptyState";
import Icon from "@/components/ui/Icon";

export default async function SectionHome({ params }: { params: Promise<{ section: string }> }) {
  const section = (await params).section as Section;
  const [settings, categories, featured, latest, refs] = await Promise.all([
    getSettings(),
    getCategories(),
    getProducts({ section, featuredOnly: true, limit: 8 }),
    getProducts({ section, limit: 8 }),
    getReferences(section, 6),
  ]);
  const products = featured.length ? featured : latest;
  const tagline = settingText(settings, `section_${section}_tagline`);
  const men = section === "men";

  return (
    <div className="mx-auto max-w-7xl px-4">
      <section className={`relative mt-4 overflow-hidden rounded-card ${men ? "men-concrete border border-line" : "women-candy women-fluff"} px-6 py-14 sm:px-12 sm:py-24`}>
        <h1 className={`font-display text-[17vw] leading-[0.85] sm:text-8xl ${men ? "men-chrome-text" : "women-chrome-text"}`}>
          {men ? "MEN" : "women"}
        </h1>
        <p className="mt-5 max-w-lg text-base text-muted sm:text-lg">{tagline || "Sneakers, ropa y accesorios."}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/${section}/catalogo`} className="btn btn-primary">Ver catálogo</Link>
          <Link href={`/${section}/buscar-por-foto`} className="btn btn-ghost">
            <Icon name="camera" size={18} /> Buscar por foto
          </Link>
        </div>
      </section>

      <section className="mt-10" aria-label="Categorías">
        <div className="grid grid-cols-3 gap-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/${section}/catalogo/${c.slug}`}
              className={`card flex min-h-24 items-end p-4 transition-colors hover:border-accent sm:min-h-32 ${men ? "men-brushed" : ""}`}
            >
              <span className="font-display min-w-0 break-words text-[15px] leading-tight sm:text-3xl">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl sm:text-4xl">{featured.length ? "Destacados" : "Lo más nuevo"}</h2>
          {products.length > 0 && (
            <Link href={`/${section}/catalogo`} className="text-sm font-bold underline underline-offset-4">Ver todo</Link>
          )}
        </div>
        {products.length ? (
          <ProductGrid products={products} />
        ) : (
          <EmptyState
            title="Estamos preparando el catálogo"
            text="Muy pronto verás aquí nuestra selección. Mientras tanto, envíanos una foto de lo que buscas."
            action={{ href: `/${section}/buscar-por-foto`, label: "Buscar por fotografía" }}
          />
        )}
      </section>

      <div className="mt-14">
        <PhotoSearchCTA section={section} />
      </div>

      {refs.length > 0 && (
        <section className="mt-14">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl">Referencias</h2>
              <p className="mt-1 text-sm text-muted">Productos que hemos conseguido y entregado anteriormente.</p>
            </div>
            <Link href={`/${section}/referencias`} className="shrink-0 text-sm font-bold underline underline-offset-4">Ver todas</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {refs.map((r) => (
              <ReferenceCard key={r.id} item={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
