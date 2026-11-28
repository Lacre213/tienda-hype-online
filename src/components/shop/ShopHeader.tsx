"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { useCart } from "./cart";
import type { Section } from "@/lib/types";

/** Encabezado mínimo: logo, Mis pedidos y carrito. */
export default function ShopHeader({ section }: { section: Section }) {
  const { count, ready } = useCart();
  const base = `/${section}`;
  const men = section === "men";

  // Logo de la "t" (MEN), pegado a una orilla del encabezado
  const edgeLogo = (side: "left" | "right") => (
    <Link
      href={base}
      className={`absolute top-1/2 z-10 -translate-y-1/2 ${side === "left" ? "left-2 sm:left-3" : "right-2 sm:right-3"}`}
      aria-label={`HYPE ${section.toUpperCase()} — inicio`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-t-icono-verde.svg" alt="" className="block h-14 w-auto sm:h-16" />
    </Link>
  );

  return (
    <header className={`sticky top-0 z-40 border-b border-line ${men ? "men-solid" : "bg-[#fff8fc]/95 backdrop-blur"}`}>
      {men && edgeLogo("left")}
      {men && edgeLogo("right")}
      <div className={`relative mx-auto flex max-w-7xl items-center gap-2 ${men ? "h-20 px-14 sm:px-16" : "h-16 px-4"}`}>
        {men ? (
          // Centro reservado para "the cream" (diseño pendiente)
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden />
        ) : (
          <Link
            href={base}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            aria-label={`HYPE ${section.toUpperCase()} — inicio`}
          >
            <span className="font-display women-chrome-text text-[1.7rem]">hype</span>
            <span className="absolute bottom-1.5 left-full ml-2 hidden text-xs font-bold tracking-[0.25em] text-muted sm:inline">{section.toUpperCase()}</span>
          </Link>
        )}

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
