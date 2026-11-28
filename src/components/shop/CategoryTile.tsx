import Link from "next/link";
import type { Category, Section } from "@/lib/types";
import { publicImage } from "@/lib/format";

/** Categorías que tienen su nombre dibujado con la letra de la marca (public/brand/categorias). */
// Ancho de cada nombre respecto al más largo, para que todas las letras queden del mismo tamaño
const LETTERED: Record<string, number> = { sneakers: 82.4, playeras: 80, sudaderas: 92.5, pantalones: 99.8, gorras: 60.7, accesorios: 100 };

/**
 * Cuadro de categoría: nombre centrado con la letra de la marca (cromo en MEN,
 * negro en WOMEN). Al pasar el cursor, si hay foto cargada en el panel, se muestra la foto.
 */
export default function CategoryTile({ category, section, className = "" }: { category: Category; section: Section; className?: string }) {
  const photo = publicImage("catalogo", (section === "men" ? category.hover_image_men : category.hover_image_women) ?? "");
  const lettered = LETTERED[category.slug];
  return (
    <Link
      href={`/${section}/catalogo/${category.slug}`}
      aria-label={category.name}
      className={`card group relative flex min-h-24 items-center justify-center overflow-hidden p-3 sm:min-h-32 ${className}`}
    >
      <span className={`relative z-10 flex w-full items-center justify-center transition-opacity duration-300 ${photo ? "group-hover:opacity-0 group-focus-visible:opacity-0" : ""}`}>
        {lettered ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/brand/categorias/${section}-${category.slug}.png`} alt="" className="mx-auto block h-auto" style={{ width: `${lettered * 0.82}%` }} />
        ) : (
          <span className="font-display min-w-0 break-words text-center text-lg leading-tight sm:text-2xl">{category.name}</span>
        )}
      </span>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
        />
      )}
    </Link>
  );
}
