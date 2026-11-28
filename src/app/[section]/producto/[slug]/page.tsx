import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getProductBySlug, getSettings, getSizeSystems, settingText } from "@/lib/data";
import { AVAILABILITY_HELP } from "@/lib/constants";
import { money, publicImage } from "@/lib/format";
import type { Section } from "@/lib/types";
import Gallery from "@/components/shop/Gallery";
import AddToCart from "@/components/shop/AddToCart";
import { AvailabilityBadge } from "@/components/shop/ProductCard";
import PhotoSearchCTA from "@/components/shop/PhotoSearchCTA";
import EventPing from "@/components/shop/EventPing";

type P = { params: Promise<{ section: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { section, slug } = await params;
  const p = await getProductBySlug(section as Section, slug);
  if (!p) return { title: "Producto no encontrado" };
  const img = publicImage("catalogo", p.product_images?.[0]?.path);
  const title = [p.brand, p.name].filter(Boolean).join(" ");
  return {
    title,
    description: p.description?.slice(0, 160) || `${title} en HYPE ${section.toUpperCase()}.`,
    alternates: { canonical: `/${section}/producto/${slug}` },
    openGraph: { title, images: img ? [{ url: img }] : undefined },
  };
}

export default async function ProductPage({ params }: P) {
  const { section, slug } = await params;
  const p = await getProductBySlug(section as Section, slug);
  if (!p) notFound();
  const [cats, systems, settings] = await Promise.all([getCategories(), getSizeSystems(), getSettings()]);
  const cat = cats.find((c) => c.id === p.category_id);
  const system = systems.find((s) => s.id === p.size_system_id);
  const conditions = settingText(settings, "purchase_conditions");
  const images = (p.product_images ?? []).map((i) => ({
    full: publicImage("catalogo", i.path)!,
    thumb: publicImage("catalogo", i.thumb_path ?? i.path)!,
  }));
  const price = money(p.price);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    model: p.model ?? undefined,
    description: p.description ?? undefined,
    image: images.map((i) => i.full),
    offers:
      p.price !== null
        ? {
            "@type": "Offer",
            priceCurrency: "MXN",
            price: p.price,
            availability:
              p.availability === "confirmada"
                ? "https://schema.org/InStock"
                : p.availability === "no_disponible"
                  ? "https://schema.org/OutOfStock"
                  : "https://schema.org/PreOrder",
          }
        : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-4">
      <EventPing type="vista_producto" section={p.section} product={p.id} category={p.category_id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Ruta">
        <Link href={`/${section}/catalogo`} className="hover:text-fg">Catálogo</Link>
        {cat && (
          <>
            {" / "}
            <Link href={`/${section}/catalogo/${cat.slug}`} className="hover:text-fg">{cat.name}</Link>
          </>
        )}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
        <Gallery images={images} alt={p.name} />

        <div className="lg:sticky lg:top-24 lg:self-start">
          {p.brand && <p className="text-sm font-bold uppercase tracking-widest text-muted">{p.brand}</p>}
          <h1 className="font-display mt-1 text-3xl sm:text-5xl">{p.name || "Producto"}</h1>
          {p.model && <p className="mt-1 text-sm text-muted">Modelo: {p.model}</p>}

          <p className="mt-5 text-3xl font-bold">{price ?? <span className="text-xl text-muted">Precio a consultar</span>}</p>

          <div className="mt-3">
            <AvailabilityBadge value={p.availability} className="text-sm" />
            <p className="mt-1 text-sm text-muted">{AVAILABILITY_HELP[p.availability]}</p>
            {p.lead_time && <p className="mt-1 text-sm"><span className="font-bold">Tiempo estimado:</span> {p.lead_time}</p>}
          </div>

          <div className="mt-6">
            <AddToCart
              product={{
                product_id: p.id,
                slug: p.slug,
                section: p.section,
                name: p.name,
                brand: p.brand,
                image: images[0]?.thumb ?? null,
                price: p.price,
                availability: p.availability,
                sizes: p.sizes,
                colors: p.colors,
              }}
              sizeSystem={system?.name ?? null}
            />
          </div>

          {p.description && (
            <div className="mt-8">
              <h2 className="text-sm font-bold uppercase tracking-widest">Descripción</h2>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-muted">{p.description}</p>
            </div>
          )}
          {p.measurements && (
            <div className="mt-6">
              <h2 className="text-sm font-bold uppercase tracking-widest">Medidas</h2>
              <p className="mt-2 whitespace-pre-line text-[15px] text-muted">{p.measurements}</p>
            </div>
          )}

          <div className="card mt-8 p-4 text-sm">
            <h2 className="font-bold">Condiciones de compra</h2>
            {p.availability !== "confirmada" && (
              <p className="mt-2 text-muted">
                Antes de cobrarte confirmamos contigo existencia, precio final y tiempo de entrega. No se realiza ningún cargo hasta entonces.
              </p>
            )}
            {conditions && <p className="mt-2 whitespace-pre-line text-muted">{conditions}</p>}
            <p className="mt-2">
              <Link href={`/${section}/info/envios`} className="font-bold underline underline-offset-4">Envíos</Link>
              {" · "}
              <Link href={`/${section}/info/cambios`} className="font-bold underline underline-offset-4">Cambios</Link>
              {" · "}
              <Link href={`/${section}/info/devoluciones`} className="font-bold underline underline-offset-4">Devoluciones</Link>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-14">
        <PhotoSearchCTA section={section as Section} category={cat?.slug} compact />
      </div>
    </div>
  );
}
