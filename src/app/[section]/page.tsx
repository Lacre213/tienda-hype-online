import Link from "next/link";
import { getCategories, getReferences, getSettings, settingText } from "@/lib/data";
import type { Section } from "@/lib/types";
import ReferenceCard from "@/components/shop/ReferenceCard";
import EmptyState from "@/components/shop/EmptyState";
import { GROUPS } from "@/lib/groups";
import Mono from "@/components/home/Mono";
import { publicImage } from "@/lib/format";

/** Orden de los cuadros después de la frase. */
const ORDER = ["parte-superior", "cabeza", "calzado", "parte-inferior", "accesorios"];
/** Tamaño de cada monito dentro de su cuadro. */
const ICON_SIZE = { cabeza: "h-[54%]", torso: "h-[62%]", piernas: "h-[62%]" } as const;
/** Tamaño de cada dibujo (gorra, tenis, playera, pantalón) dentro de su cuadro. */
const IMG_SIZE: Record<string, string> = { cabeza: "w-[64%]", calzado: "w-[72%]", "parte-superior": "h-[64%] w-auto", "parte-inferior": "h-[68%] w-auto", accesorios: "w-[76%]" };

export default async function SectionHome({ params }: { params: Promise<{ section: string }> }) {
  const section = (await params).section as Section;
  const [settings, categories, refs] = await Promise.all([getSettings(), getCategories(), getReferences(section, 8)]);
  const howItWorks = settingText(settings, "home_how_it_works").trim();
  const men = section === "men";
  const opt = men ? "men-option" : "women-option";

  return (
    <div className="mx-auto max-w-7xl px-4">
      {/* Una sola cuadrícula de 3 columnas:
          frase · torso · gorra
          calzado · parte inferior · accesorios */}
      <section id="categorias" className="mt-4 scroll-mt-24" aria-label="Categorías">
        <div className="grid grid-cols-3 items-center gap-3 sm:gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={men ? "/brand/frase-men.png" : "/brand/frase-women-negra.png?v=2"}
            alt="La vida es muy corta para no tener estilo"
            className="mx-auto w-full object-contain sm:max-w-[92%]"
          />
          {ORDER.map((slug) => {
            const g = GROUPS.find((x) => x.slug === slug);
            if (!g) return null;
            const cat = g.photoFrom ? categories.find((c) => c.slug === g.photoFrom) : undefined;
            const cutout = men ? g.cutoutMen : undefined;
            const full = men ? g.photoMen : g.photoWomen;
            const catPhoto = cat ? (men ? cat.hover_image_men : cat.hover_image_women) : null;
            const photo = cutout ? null : full ? full : catPhoto ? publicImage("catalogo", catPhoto) : null;
            return (
              <Link
                key={g.slug}
                href={`/${section}/grupo/${g.slug}`}
                aria-label={g.name}
                className={`card group relative flex aspect-square items-center justify-center overflow-hidden p-2 text-center transition-colors sm:p-4 ${opt}`}
              >
                {g.icon ? (
                  // Dibujo del monito en lugar del nombre
                  <Mono kind={g.icon} section={section} className={`relative z-10 ${ICON_SIZE[g.icon]} w-auto transition-opacity duration-300 ${photo || cutout ? "group-hover:opacity-0 group-focus-visible:opacity-0" : ""}`} />
                ) : g.iconImg ? (
                  // Dibujo de la prenda en lugar del nombre
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.iconImg} alt="" className={`relative z-10 ${IMG_SIZE[g.slug] ?? "w-[72%]"} transition-opacity duration-300 ${photo || cutout ? "group-hover:opacity-0 group-focus-visible:opacity-0" : ""}`} />
                ) : (
                  <span className={`font-display relative z-10 text-base leading-tight transition-opacity duration-300 sm:text-4xl ${photo || cutout ? "group-hover:opacity-0 group-focus-visible:opacity-0" : ""}`}>{g.name}</span>
                )}
                {cutout && (
                  // Fondo de algodón azul (sin logos) con el producto recortado, del ancho del nombre
                  <span className="absolute inset-0 flex items-center justify-center bg-[url(/textures/algodon-azul.jpg)] bg-cover bg-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cutout} alt="" loading="lazy" className="w-[58%] drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]" />
                  </span>
                )}
                {photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo}
                    alt=""
                    loading="lazy"
                    className={`absolute inset-0 h-full w-full opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 ${full ? "bg-black object-contain" : "object-cover"}`}
                  />
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Cómo funciona el bajo pedido (debajo de las categorías) */}
      {(
        <section className={`card ${opt} mt-6 p-5 sm:mt-10 sm:p-8`}>
          <h1 className="font-display text-2xl leading-tight sm:text-4xl">¿Cómo funciona el bajo pedido?</h1>
          <p className="mt-2 whitespace-pre-line text-sm text-muted sm:mt-4 sm:text-base">
            {howItWorks || "Sube la foto del producto que buscas y te enviamos opciones."}
          </p>
        </section>
      )}

      {/* Envíos realizados / evidencias de venta */}
      <section className="on-cotton mt-12">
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
          <EmptyState className={opt} icon="box" title="Muy pronto" text="Aquí publicaremos las fotos de los pedidos que entreguemos." />
        )}
      </section>
    </div>
  );
}
