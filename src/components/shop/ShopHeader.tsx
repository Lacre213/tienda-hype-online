"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import { useCart } from "./cart";
import type { Section } from "@/lib/types";

export default function ShopHeader({ section, categories }: { section: Section; categories: { slug: string; name: string }[] }) {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const base = `/${section}`;
  const other: Section = section === "men" ? "women" : "men";

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const links = [
    { href: base, label: "Inicio", exact: true },
    { href: `${base}/catalogo`, label: "Catálogo", exact: true },
    ...categories.map((c) => ({ href: `${base}/catalogo/${c.slug}`, label: c.name, exact: false })),
    { href: `${base}/referencias`, label: "Referencias", exact: false },
    { href: `${base}/buscar-por-foto`, label: "Buscar por foto", exact: false },
    { href: `${base}/atencion`, label: "Atención", exact: false },
    { href: `${base}/mis-pedidos`, label: "Mis pedidos", exact: false },
  ];
  const isActive = (l: { href: string; exact: boolean }) => (l.exact ? pathname === l.href : pathname.startsWith(l.href));

  const wordmark =
    section === "men" ? (
      <span className="font-display men-chrome-text text-3xl">HYPE</span>
    ) : (
      <span className="font-display women-chrome-text text-[1.7rem]">hype</span>
    );

  return (
    <header className={`sticky top-0 z-40 border-b border-line ${section === "men" ? "bg-[#080808]/95" : "bg-[#fff8fc]/95"} backdrop-blur`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4">
        <button
          type="button"
          className="-ml-2 flex h-11 w-11 items-center justify-center lg:hidden"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={open}
        >
          <Icon name="menu" />
        </button>

        <Link href={base} className="flex items-baseline gap-2" aria-label={`HYPE ${section.toUpperCase()} — inicio`}>
          {wordmark}
          <span className="text-xs font-bold tracking-[0.25em] text-muted">{section.toUpperCase()}</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Principal">
          {links.slice(1, -1).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-ui px-3 py-2 text-sm font-semibold transition-colors ${isActive(l) ? "bg-surface-2 text-fg" : "text-muted hover:text-fg"}`}
              aria-current={isActive(l) ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <Link
            href={`/${other}`}
            className="hidden rounded-ui border border-line px-3 py-2 text-xs font-bold tracking-widest sm:inline-flex"
          >
            {other.toUpperCase()}
          </Link>
          <Link href={`${base}/mis-pedidos`} className="hidden h-11 w-11 items-center justify-center lg:flex" aria-label="Mis pedidos">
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

      {/* Accesos rápidos en celular */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden">
        {links.slice(1, 2 + categories.length).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`shrink-0 rounded-ui border px-3 py-1.5 text-sm font-semibold ${isActive(l) ? "border-accent bg-accent text-accent-fg" : "border-line text-muted"}`}
          >
            {l.label}
          </Link>
        ))}
        <Link href={`${base}/buscar-por-foto`} className="flex shrink-0 items-center gap-1 rounded-ui border border-line px-3 py-1.5 text-sm font-semibold text-muted">
          <Icon name="camera" size={16} /> Buscar por foto
        </Link>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <button className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-label="Cerrar menú" />
          <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-sm flex-col overflow-y-auto bg-bg p-5 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              {wordmark}
              <button className="flex h-11 w-11 items-center justify-center" onClick={() => setOpen(false)} aria-label="Cerrar menú">
                <Icon name="close" />
              </button>
            </div>
            <nav className="flex flex-col" aria-label="Menú principal">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`border-b border-line py-4 text-lg font-bold ${isActive(l) ? "text-fg" : "text-muted"}`}
                >
                  {l.label}
                </Link>
              ))}
              <Link href={`${base}/carrito`} className="border-b border-line py-4 text-lg font-bold text-muted">
                Carrito {ready && count > 0 ? `(${count})` : ""}
              </Link>
            </nav>
            <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
              <Link href={`/${other}`} className="btn btn-ghost">
                Ir a {other.toUpperCase()}
              </Link>
              <Link href="/" className="btn btn-ghost">
                Portada
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
