import Link from "next/link";
import type { Product } from "@/lib/types";
import { AVAILABILITY_LABEL } from "@/lib/constants";
import { money, publicImage } from "@/lib/format";

export function AvailabilityBadge({ value, className = "" }: { value: Product["availability"]; className?: string }) {
  const tone =
    value === "confirmada" ? "text-ok" : value === "no_disponible" ? "text-bad" : "text-warn";
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${tone} ${className}`}>
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
      {AVAILABILITY_LABEL[value]}
    </span>
  );
}

export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const img = product.product_images?.[0];
  const src = publicImage("catalogo", img?.thumb_path ?? img?.path);
  const price = money(product.price);
  return (
    <Link href={`/${product.section}/producto/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-surface-2">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">Sin foto</div>
        )}
        {product.featured && (
          <span className="absolute left-2 top-2 rounded-ui bg-accent px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-fg">
            Destacado
          </span>
        )}
      </div>
      <div className="mt-2.5 space-y-0.5 px-0.5">
        {product.brand && <p className="text-xs font-bold uppercase tracking-wider text-muted">{product.brand}</p>}
        <p className="line-clamp-2 text-sm font-semibold leading-snug">{product.name || "Producto"}</p>
        <p className="text-base font-bold">{price ?? <span className="text-sm font-semibold text-muted">Precio a consultar</span>}</p>
        <AvailabilityBadge value={product.availability} />
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} />
      ))}
    </div>
  );
}
