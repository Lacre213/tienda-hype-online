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
      {/* Degradado cromado para los íconos de MEN */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <linearGradient id="chrome-stroke" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.38" stopColor="#bebebe" />
            <stop offset="0.5" stopColor="#5c5c5c" />
            <stop offset="0.6" stopColor="#8a8a8a" />
            <stop offset="0.85" stopColor="#f2f2f2" />
            <stop offset="1" stopColor="#c8c8c8" />
          </linearGradient>
        </defs>
      </svg>
      {edgeLogo("left")}
      {edgeLogo("right")}
      <div className="relative mx-auto flex h-20 max-w-7xl items-center gap-2 px-14 sm:px-16">
        {/* Centro: "The cream" (WOMEN con letras de algodón de azúcar, MEN en cromado) */}
        {(
          <Link href={base} className="absolute left-16 top-1/2 -translate-y-1/2 sm:left-1/2 sm:-translate-x-1/2" aria-label="The cream — inicio">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={section === "women" ? "/brand/the-cream-algodon.png" : "/brand/the-cream-cromo.png"} alt="The cream" className="block h-8 w-auto sm:h-12" />
          </Link>
        )}
        <div className={`ml-auto flex items-center gap-1 ${section === "women" ? "text-[#ff5fae]" : "chrome-icons"}`}>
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
