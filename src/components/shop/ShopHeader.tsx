"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { useCart } from "./cart";
import type { Section } from "@/lib/types";

/** Encabezado mínimo: logos en las orillas, Mis pedidos y carrito. */
export default function ShopHeader({ section }: { section: Section }) {
  const { count, ready } = useCart();
  const base = `/${section}`;
  const logo = section === "men" ? "/brand/logo-t-icono-verde.svg" : "/brand/logo-t-icono-rosa.svg";

  // Logo de la "t" pegado a una orilla del encabezado (verde en MEN, rosa en WOMEN)
  const edgeLogo = (side: "left" | "right") => (
    <Link
      href={base}
      className={`absolute top-1/2 z-10 -translate-y-1/2 ${side === "left" ? "left-2 sm:left-3" : "right-2 sm:right-3"}`}
      aria-label={`HYPE ${section.toUpperCase()} — inicio`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="" className="block h-14 w-auto sm:h-16" />
    </Link>
  );

  return (
    <header className="men-solid shop-black sticky top-0 z-40 border-b border-line">
      {edgeLogo("left")}
      {edgeLogo("right")}
      <div className="relative mx-auto flex h-20 max-w-7xl items-center gap-2 px-14 sm:px-16">
        {/* Centro reservado para "the cream" (diseño pendiente) */}
        <div className="ml-auto flex items-center gap-1">
          <Link href={`${base}/mis-pedidos`} className="flex h-11 w-11 items-center justify-center" aria-label="Mis pedidos">
            <Icon name="box" />
          </Link>
          <Link href={`${base}/carrito`} className="relative flex h-11 w-11 items-center justify-center" aria-label={`Carrito, ${count} productos`}>
            <Icon name="cart" />
            {ready && count > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-fg">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
