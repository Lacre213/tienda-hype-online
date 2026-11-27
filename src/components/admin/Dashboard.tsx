"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader, Stat } from "./ui";
import Icon from "@/components/ui/Icon";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { FlowStatus } from "@/lib/types";

type Counts = Record<string, number>;

export default function Dashboard() {
  const [c, setC] = useState<Counts | null>(null);
  const [setup, setSetup] = useState<{ products: number; whatsapp: boolean; privacy: boolean } | null>(null);

  useEffect(() => {
    const sb = supabaseBrowser();
    const countReq = (st: FlowStatus[]) => sb.from("requests").select("id", { count: "exact", head: true }).in("status", st);
    const countOrd = (st: FlowStatus[]) => sb.from("orders").select("id", { count: "exact", head: true }).in("status", st);
    (async () => {
      const [nuevas, pendientes, preparadas, enviadas, interesados, porConfirmar, pendPago, pagados, transito, entregados, mensajes, productos, wa, priv] = await Promise.all([
        countReq(["nueva_solicitud"]),
        countReq(["en_revision", "consultando_proveedor", "producto_localizado"]),
        countReq(["cotizacion_preparada"]),
        countReq(["cotizacion_enviada"]),
        countReq(["cliente_interesado"]),
        countOrd(["en_revision"]),
        countOrd(["pendiente_pago"]),
        countOrd(["pagado", "en_preparacion"]),
        countOrd(["en_transito"]),
        countOrd(["entregado"]),
        sb.from("conversations").select("id", { count: "exact", head: true }).neq("status", "atendida").or("needs_human.eq.true,unread_admin.gt.0"),
        sb.from("products").select("id", { count: "exact", head: true }).eq("status", "publicado"),
        sb.from("settings").select("value").eq("key", "whatsapp_number").maybeSingle(),
        sb.from("info_pages").select("published").eq("slug", "privacidad").maybeSingle(),
      ]);
      setC({
        nuevas: nuevas.count ?? 0, pendientes: pendientes.count ?? 0, preparadas: preparadas.count ?? 0, enviadas: enviadas.count ?? 0,
        interesados: interesados.count ?? 0, porConfirmar: porConfirmar.count ?? 0, pendPago: pendPago.count ?? 0, pagados: pagados.count ?? 0,
        transito: transito.count ?? 0, entregados: entregados.count ?? 0, mensajes: mensajes.count ?? 0,
      });
      setSetup({ products: productos.count ?? 0, whatsapp: !!wa.data?.value, privacy: !!priv.data?.published });
    })();
  }, []);

  const shortcuts = [
    { href: "/admin/catalogo/nuevo", label: "Crear publicación", icon: "plus" },
    { href: "/admin/catalogo", label: "Administrar catálogo", icon: "bag" },
    { href: "/admin/referencias", label: "Referencias", icon: "star" },
    { href: "/admin/solicitudes", label: "Solicitudes", icon: "camera" },
    { href: "/admin/cotizaciones", label: "Cotizaciones", icon: "tag" },
    { href: "/admin/pedidos", label: "Pedidos", icon: "box" },
    { href: "/admin/mensajes", label: "Mensajes", icon: "chat" },
    { href: "/admin/estadisticas", label: "Estadísticas", icon: "chart" },
    { href: "/admin/configuracion", label: "Configuración", icon: "gear" },
  ];

  return (
    <div>
      <PageHeader title="Hola 👋" subtitle="Esto es lo que necesita tu atención hoy." />

      {setup && (setup.products === 0 || !setup.whatsapp || !setup.privacy) && (
        <section className="card mb-6 space-y-2 border-2 border-[#0a0a0a] bg-white p-4 text-sm">
          <p className="font-black">Para dejar lista tu tienda</p>
          {setup.products === 0 && <Link href="/admin/catalogo/nuevo" className="flex items-center gap-2 underline"><Icon name="plus" size={16} /> Publica tu primer producto</Link>}
          {!setup.whatsapp && <Link href="/admin/configuracion" className="flex items-center gap-2 underline"><Icon name="whatsapp" size={16} /> Agrega el WhatsApp de la tienda</Link>}
          {!setup.privacy && <Link href="/admin/configuracion?tab=paginas" className="flex items-center gap-2 underline"><Icon name="tag" size={16} /> Escribe y publica tu aviso de privacidad</Link>}
        </section>
      )}

      {!c ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-card" />)}</div>
      ) : (
        <>
          <p className="mb-2 text-sm font-bold text-muted">Solicitudes por fotografía</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="Nuevas" value={c.nuevas} href="/admin/solicitudes" tone="alert" />
            <Stat label="Pendientes" value={c.pendientes} href="/admin/solicitudes" />
            <Stat label="Cotizaciones preparadas" value={c.preparadas} href="/admin/cotizaciones" />
            <Stat label="Cotizaciones enviadas" value={c.enviadas} href="/admin/cotizaciones" />
            <Stat label="Clientes interesados" value={c.interesados} href="/admin/solicitudes" tone="alert" />
          </div>
          <p className="mb-2 mt-6 text-sm font-bold text-muted">Pedidos</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="Por confirmar" value={c.porConfirmar} href="/admin/pedidos" tone="alert" />
            <Stat label="Pendientes de pago" value={c.pendPago} href="/admin/pedidos" />
            <Stat label="Pagados" value={c.pagados} href="/admin/pedidos" tone="alert" />
            <Stat label="En tránsito" value={c.transito} href="/admin/pedidos" />
            <Stat label="Entregados" value={c.entregados} href="/admin/pedidos" />
          </div>
          <p className="mb-2 mt-6 text-sm font-bold text-muted">Atención</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="Mensajes pendientes" value={c.mensajes} href="/admin/mensajes" tone="alert" />
          </div>
        </>
      )}

      <p className="mb-2 mt-8 text-sm font-bold text-muted">Accesos directos</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {shortcuts.map((s) => (
          <Link key={s.href} href={s.href} className="card flex flex-col items-center gap-2 bg-white p-4 text-center text-xs font-bold hover:border-[#0a0a0a]">
            <Icon name={s.icon} /> {s.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
