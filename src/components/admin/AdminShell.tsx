"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ToastProvider } from "./ui";

const NAV = [
  { href: "/admin", label: "Inicio", icon: "home", exact: true },
  { href: "/admin/catalogo", label: "Catálogo", icon: "bag" },
  { href: "/admin/referencias", label: "Referencias", icon: "star" },
  { href: "/admin/solicitudes", label: "Solicitudes", icon: "camera" },
  { href: "/admin/cotizaciones", label: "Cotizaciones", icon: "tag" },
  { href: "/admin/pedidos", label: "Pedidos", icon: "box" },
  { href: "/admin/mensajes", label: "Mensajes", icon: "chat" },
  { href: "/admin/estadisticas", label: "Estadísticas", icon: "chart" },
  { href: "/admin/configuracion", label: "Configuración", icon: "gear" },
];
const MOBILE = ["/admin", "/admin/catalogo", "/admin/solicitudes", "/admin/mensajes"];

export default function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [more, setMore] = useState(false);
  const active = (n: (typeof NAV)[number]) => (n.exact ? pathname === n.href : pathname.startsWith(n.href));

  useEffect(() => setMore(false), [pathname]);

  async function logout() {
    await supabaseBrowser().auth.signOut();
    router.replace("/admin/entrar");
  }

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-[#f5f5f5] text-fg">
        {/* Barra lateral en computadora */}
        <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-white p-4 lg:flex">
          <Link href="/admin" className="mb-6 px-2 text-xl font-black tracking-tight">HYPE · Panel</Link>
          <Link href="/admin/catalogo/nuevo" className="btn btn-primary mb-5">
            <Icon name="plus" size={18} /> Crear publicación
          </Link>
          <nav className="flex flex-col gap-0.5">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center gap-3 rounded-ui px-3 py-2.5 text-sm font-semibold ${active(n) ? "bg-[#0a0a0a] text-white" : "text-muted hover:bg-surface-2 hover:text-fg"}`}
              >
                <Icon name={n.icon} size={19} /> {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto space-y-2 border-t border-line pt-4 text-xs text-muted">
            <p className="truncate px-2">{email}</p>
            <div className="flex gap-2">
              <Link href="/" target="_blank" className="btn btn-ghost min-h-9 flex-1 px-2 text-xs">Ver tienda</Link>
              <button onClick={logout} className="btn btn-ghost min-h-9 flex-1 px-2 text-xs">Salir</button>
            </div>
          </div>
        </aside>

        {/* Barra superior en celular */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
          <Link href="/admin" className="font-black tracking-tight">HYPE · Panel</Link>
          <Link href="/admin/catalogo/nuevo" className="btn btn-primary min-h-10 px-3 text-sm">
            <Icon name="plus" size={18} /> Publicar
          </Link>
        </header>

        <main className="pb-24 lg:ml-60 lg:pb-10">
          <div className="mx-auto max-w-6xl px-4 py-5 lg:px-8 lg:py-8">{children}</div>
        </main>

        {/* Navegación inferior en celular */}
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Panel">
          {NAV.filter((n) => MOBILE.includes(n.href)).map((n) => (
            <Link key={n.href} href={n.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold ${active(n) ? "text-fg" : "text-muted"}`}>
              <Icon name={n.icon} size={22} /> {n.label}
            </Link>
          ))}
          <button onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold text-muted">
            <Icon name="menu" size={22} /> Más
          </button>
        </nav>

        {more && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <button className="absolute inset-0 bg-black/40" onClick={() => setMore(false)} aria-label="Cerrar" />
            <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 pb-8">
              <div className="grid grid-cols-3 gap-2">
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className={`flex flex-col items-center gap-1 rounded-ui p-3 text-xs font-bold ${active(n) ? "bg-[#0a0a0a] text-white" : "bg-surface-2"}`}>
                    <Icon name={n.icon} /> {n.label}
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <Link href="/" target="_blank" className="btn btn-ghost flex-1">Ver tienda</Link>
                <button onClick={logout} className="btn btn-ghost flex-1">Salir</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToastProvider>
  );
}
