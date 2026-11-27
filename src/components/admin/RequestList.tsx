"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Empty, Loading, PageHeader, Segmented, StatusBadge } from "./ui";
import { dateTime } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { FlowStatus, Section } from "@/lib/types";

type Row = {
  id: string; code: string; section: Section; status: FlowStatus; brand: string | null; model: string | null;
  size: string | null; size_system: string | null; customer_name: string; customer_email: string; created_at: string;
  customer_response: string | null; categories: { name: string } | null; request_images: { path: string; sort: number }[];
};

const GROUPS: Record<string, FlowStatus[] | null> = {
  nuevas: ["nueva_solicitud", "en_revision"],
  proceso: ["consultando_proveedor", "producto_localizado", "cotizacion_preparada"],
  enviadas: ["cotizacion_enviada"],
  interesados: ["cliente_interesado", "pendiente_pago"],
  cerradas: ["sin_disponibilidad", "pagado", "en_preparacion", "en_transito", "entregado", "cancelado", "cerrado"],
  todas: null,
};

export default function RequestList() {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [group, setGroup] = useState<keyof typeof GROUPS>("nuevas");
  const [section, setSection] = useState<"all" | Section>("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await sb
        .from("requests")
        .select("id,code,section,status,brand,model,size,size_system,customer_name,customer_email,created_at,customer_response,categories(name),request_images(path,sort)")
        .order("created_at", { ascending: false })
        .limit(500);
      const list = (data as unknown as Row[]) ?? [];
      setRows(list);
      const firsts = list.map((r) => [...r.request_images].sort((a, b) => a.sort - b.sort)[0]?.path).filter(Boolean) as string[];
      if (firsts.length) {
        const { data: signed } = await sb.storage.from("solicitudes").createSignedUrls(firsts.slice(0, 200), 3600);
        const map: Record<string, string> = {};
        (signed ?? []).forEach((s) => { if (s.path && s.signedUrl) map[s.path] = s.signedUrl; });
        setThumbs(map);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    Object.entries(GROUPS).forEach(([k, st]) => (c[k] = (rows ?? []).filter((r) => !st || st.includes(r.status)).length));
    return c;
  }, [rows]);

  const visible = useMemo(() => {
    const st = GROUPS[group];
    const term = q.trim().toLowerCase();
    return (rows ?? []).filter(
      (r) =>
        (!st || st.includes(r.status)) &&
        (section === "all" || r.section === section) &&
        (!term || `${r.code} ${r.customer_name} ${r.customer_email} ${r.brand ?? ""} ${r.model ?? ""}`.toLowerCase().includes(term)),
    );
  }, [rows, group, section, q]);

  return (
    <div>
      <PageHeader title="Solicitudes por fotografía" subtitle="Clientes que te enviaron fotos para que les consigas un producto." />
      <div className="mb-4 space-y-3">
        <Segmented
          value={group}
          onChange={setGroup}
          options={[
            { value: "nuevas", label: `Nuevas (${counts.nuevas ?? 0})` },
            { value: "proceso", label: `En proceso (${counts.proceso ?? 0})` },
            { value: "enviadas", label: `Propuesta enviada (${counts.enviadas ?? 0})` },
            { value: "interesados", label: `Interesados (${counts.interesados ?? 0})` },
            { value: "cerradas", label: "Cerradas" },
            { value: "todas", label: "Todas" },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <Segmented value={section} onChange={setSection} options={[{ value: "all", label: "Todo" }, { value: "men", label: "MEN" }, { value: "women", label: "WOMEN" }]} />
          <input className="field max-w-xs" placeholder="Buscar: número, nombre, marca…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {!rows ? (
        <Loading />
      ) : !visible.length ? (
        <Empty text="No hay solicitudes en esta vista." />
      ) : (
        <ul className="space-y-2">
          {visible.map((r) => {
            const first = [...r.request_images].sort((a, b) => a.sort - b.sort)[0]?.path;
            return (
              <li key={r.id}>
                <Link href={`/admin/solicitudes/${r.id}`} className="card flex items-center gap-3 bg-white p-3 hover:border-[#0a0a0a]">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-ui bg-surface-2">
                    {first && thumbs[first] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbs[first]} alt="" className="h-full w-full object-cover" loading="lazy" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <b>{r.code}</b>
                      <span className="text-xs font-bold text-muted">{r.section.toUpperCase()}</span>
                      {r.customer_response === "interesado" && <span className="text-xs font-bold text-[#1f7a3d]">⭐ Interesado</span>}
                      {r.customer_response === "mas_info" && <span className="text-xs font-bold text-[#8a5a00]">❓ Pregunta</span>}
                    </p>
                    <p className="truncate text-sm">{r.customer_name} · {r.categories?.name ?? "Sin categoría"}</p>
                    <p className="truncate text-xs text-muted">
                      {[r.brand, r.model, r.size && `Talla ${r.size} ${r.size_system ?? ""}`].filter(Boolean).join(" · ") || "Sin datos de marca"} · {dateTime(r.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
