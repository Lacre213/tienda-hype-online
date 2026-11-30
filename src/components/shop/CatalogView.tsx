import Link from "next/link";
import type { Product, Section } from "@/lib/types";
import { AvailabilityBadge } from "./ProductCard";
import Icon from "@/components/ui/Icon";
import { money, publicImage } from "@/lib/format";

/** 12 publicaciones: 3 filas de 4 columnas (2 columnas en celular). */
const SLOTS = 12;

/** Publicación compacta: la foto llena el cuadro y los datos van encima, abajo. */
function CompactCard({ product, priority }: { product: Product; priority: boolean }) {
  const img = product.product_images?.[0];
  const src = publicImage("catalogo", img?.thumb_path ?? img?.path);
  const price = money(product.price);
  return (
    <Link href={`/${product.section}/producto/${product.slug}`} className="group relative block h-full overflow-hidden">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={product.name}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">Sin foto</div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-2.5 pb-2 pt-8 text-white">
        <p className="line-clamp-1 text-sm font-semibold leading-snug">{product.name || "Producto"}</p>
        <p className="text-sm font-bold">{price ?? <span className="text-xs font-semibold text-white/70">Precio a consultar</span>}</p>
        <AvailabilityBadge value={product.availability} className="text-[11px]" />
      </div>
    </Link>
  );
}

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

      {/* Cuadros pequeños: los espacios sin producto se ven como marcos vacíos. */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {products.slice(0, SLOTS).map((p, i) => (
          <div key={p.id} className={`card aspect-[3/2] overflow-hidden ${opt}`}>
            <CompactCard product={p} priority={i < 4} />
          </div>
        ))}
        {Array.from({ length: Math.max(0, SLOTS - products.length) }, (_, i) => (
          <div key={`vacio-${i}`} className={`card aspect-[3/2] ${opt}`} aria-hidden />
        ))}
      </div>
    </div>
  );
}
