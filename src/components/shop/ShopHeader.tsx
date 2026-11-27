"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { useCart } from "./cart";
import type { Section } from "@/lib/types";

/** Encabezado mínimo: logo, Mis pedidos y carrito. */
export default function ShopHeader({ section }: { section: Section }) {
  const { count, ready } = useCart();
  const base = `/${section}`;

  const wordmark =
    section === "men" ? (
      <span className="font-display men-chrome-text text-3xl">HYPE</span>
    ) : (
      <span className="font-display women-chrome-text text-[1.7rem]">hype</span>
    );

  return (
    <header className={`sticky top-0 z-40 border-b border-line ${section === "men" ? "bg-[#080808]/95" : "bg-[#fff8fc]/95"} backdrop-blur`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4">
        <Link href={base} className="flex items-baseline gap-2" aria-label={`HYPE ${section.toUpperCase()} — inicio`}>
          {wordmark}
          <span className="text-xs font-bold tracking-[0.25em] text-muted">{section.toUpperCase()}</span>
        </Link>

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
