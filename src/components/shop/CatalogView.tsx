import Link from "next/link";
import type { Product, Section } from "@/lib/types";
import ProductCard from "./ProductCard";
import Icon from "@/components/ui/Icon";

const SLOTS = 20;

export default function CatalogView({
  section,
  title,
  products,
}: {
  section: Section;
  title: string;
  products: Product[];
  activeSlug?: string;
  q?: string;
}) {
  const opt = section === "men" ? "men-option" : "women-option";
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6">
      <h1 className="font-display text-4xl sm:text-6xl">{title}</h1>

      {/* Solo una flechita para regresar al menú de categorías */}
      <div className="mt-5">
        <Link
          href={`/${section}#categorias`}
          className="chip inline-flex h-11 w-11 items-center justify-center p-0"
          aria-label="Regresar a las categorías"
          title="Regresar a las categorías"
        >
          <Icon name="back" size={20} />
        </Link>
      </div>

      {/* 20 publicaciones, 4 por fila (2 en celular). Los espacios sin producto se ven como marcos vacíos. */}
      <div className="mt-8 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {products.slice(0, SLOTS).map((p, i) => (
          <div key={p.id} className={`card overflow-hidden p-2 ${opt}`}>
            <ProductCard product={p} priority={i < 4} />
          </div>
        ))}
        {Array.from({ length: Math.max(0, SLOTS - products.length) }, (_, i) => (
          <div key={`vacio-${i}`} className={`card ${products.length ? "h-full" : "aspect-[4/5]"} ${opt}`} aria-hidden />
        ))}
      </div>
    </div>
  );
}
