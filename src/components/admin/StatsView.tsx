"use client";

import { useEffect, useMemo, useState } from "react";
import { Loading, PageHeader, Segmented, Stat, useLookups } from "./ui";
import Icon from "@/components/ui/Icon";
import { STATUS_LABEL, ALL_STATUSES } from "@/lib/constants";
import { supabaseBrowser } from "@/lib/supabase/client";
import { alerts, byPeriod, summary, toCSV, topCounts, type StatOrder, type StatRequest } from "@/lib/stats";
import type { FlowStatus, Section } from "@/lib/types";

function Bars({ title, items, empty = "Sin datos" }: { title: string; items: { label: string; count: number }[]; empty?: string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <section className="card bg-white p-4">
      <p className="mb-3 font-bold">{title}</p>
      {!items.length ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.label} className="text-sm">
              <div className="flex justify-between gap-2"><span className="truncate">{i.label}</span><b>{i.count}</b></div>
              <div className="mt-1 h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-[#0a0a0a]" style={{ width: `${(i.count / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Columns({ title, items }: { title: string; items: { label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <section className="card bg-white p-4">
      <p className="mb-3 font-bold">{title}</p>
      <div className="flex h-40 items-end gap-1.5">
        {items.map((i) => (
          <div key={i.label} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${i.label}: ${i.count}`}>
            <span className="text-[10px] font-bold">{i.count || ""}</span>
            <div className="w-full rounded-t bg-[#0a0a0a]" style={{ height: `${(i.count / max) * 100}%`, minHeight: i.count ? 4 : 0 }} />
            <span className="w-full truncate text-center text-[9px] text-muted">{i.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function StatsView() {
  const sb = supabaseBrowser();
  const { data: lk } = useLookups();
  const [reqs, setReqs] = useState<StatRequest[] | null>(null);
  const [orders, setOrders] = useState<StatOrder[]>([]);
  const [section, setSection] = useState<"all" | Section>("all");
  const [days, setDays] = useState<"7" | "30" | "90" | "365" | "all">("90");
  const [f, setF] = useState({ category: "", brand: "", model: "", size: "", system: "", color: "", status: "" });

  useEffect(() => {
    (async () => {
      const [r, o] = await Promise.all([
        sb.from("requests").select("id,code,section,category_id,brand,model,size,size_system,color,status,located,created_at,customer_key,proposal_sent_at,customer_response").order("created_at", { ascending: false }).limit(10000),
        sb.from("orders").select("id,section,status,created_at,customer_key,request_id,total").limit(10000),
      ]);
      setReqs((r.data as StatRequest[]) ?? []);
      setOrders((o.data as StatOrder[]) ?? []);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const catName = (id: string | null) => lk?.categories.find((c) => c.id === id)?.name ?? "Sin categoría";
  const like = (v: string | null, q: string) => !q || (v ?? "").toLowerCase().includes(q.toLowerCase());

  const filtered = useMemo(() => {
    const since = days === "all" ? 0 : Date.now() - Number(days) * 864e5;
    return (reqs ?? []).filter(
      (r) =>
        (section === "all" || r.section === section) &&
        new Date(r.created_at).getTime() >= since &&
        (!f.category || r.category_id === f.category) &&
        like(r.brand, f.brand) && like(r.model, f.model) && like(r.color, f.color) &&
        (!f.size || r.size === f.size) && (!f.system || r.size_system === f.system) &&
        (!f.status || r.status === f.status),
    );
  }, [reqs, section, days, f]);

  const ordersFiltered = useMemo(() => {
    const since = days === "all" ? 0 : Date.now() - Number(days) * 864e5;
    return orders.filter((o) => (section === "all" || o.section === section) && new Date(o.created_at).getTime() >= since);
  }, [orders, section, days]);

  if (!reqs || !lk) return <Loading />;

  const s = summary(filtered, ordersFiltered);
  const sectionReqs = (reqs ?? []).filter((r) => section === "all" || r.section === section);
  const tips = alerts(sectionReqs, catName);
  const pct = (n: number | null) => (n === null ? "—" : `${n.toFixed(0)}%`);

  function exportCSV() {
    const rows = filtered.map((r) => ({
      numero: r.code, fecha: r.created_at, seccion: r.section.toUpperCase(), categoria: catName(r.category_id), marca: r.brand ?? "",
      modelo: r.model ?? "", talla: r.size ?? "", sistema: r.size_system ?? "", color: r.color ?? "", estado: STATUS_LABEL[r.status],
      localizado: r.located === null ? "" : r.located ? "sí" : "no", propuesta_enviada: r.proposal_sent_at ? "sí" : "no",
      respuesta_cliente: r.customer_response ?? "", cliente: r.customer_key,
    }));
    const blob = new Blob([toCSV(rows)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `solicitudes-${section}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div>
      <PageHeader title="Estadísticas" subtitle="Qué busca la gente, con datos reales de tus solicitudes y pedidos." actions={<button className="btn btn-ghost" onClick={exportCSV} disabled={!filtered.length}><Icon name="download" size={18} /> Exportar CSV</button>} />

      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap gap-3">
          <Segmented value={section} onChange={setSection} options={[{ value: "all", label: "MEN + WOMEN" }, { value: "men", label: "MEN" }, { value: "women", label: "WOMEN" }]} />
          <Segmented value={days} onChange={setDays} options={[{ value: "7", label: "7 días" }, { value: "30", label: "30 días" }, { value: "90", label: "90 días" }, { value: "365", label: "1 año" }, { value: "all", label: "Todo" }]} />
        </div>
        <details className="card bg-white p-3">
          <summary className="cursor-pointer text-sm font-bold">Más filtros</summary>
          <div className="mt-3 grid gap-2 sm:grid-cols-4">
            <select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} aria-label="Categoría">
              <option value="">Todas las categorías</option>
              {lk.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="field" placeholder="Marca" value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} />
            <input className="field" placeholder="Modelo" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} />
            <input className="field" placeholder="Color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} />
            <select className="field" value={f.system} onChange={(e) => setF({ ...f, system: e.target.value })} aria-label="Sistema de tallas">
              <option value="">Todos los sistemas</option>
              {lk.systems.map((x) => <option key={x.id} value={x.code}>{x.name}</option>)}
            </select>
            <input className="field" placeholder="Talla exacta" value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} />
            <select className="field" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as FlowStatus })} aria-label="Estado">
              <option value="">Todos los estados</option>
              {ALL_STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
            </select>
            <button className="btn btn-ghost" onClick={() => setF({ category: "", brand: "", model: "", size: "", system: "", color: "", status: "" })}>Limpiar filtros</button>
          </div>
        </details>
      </div>

      {tips.length > 0 && (
        <section className="mb-5 space-y-2">
          <p className="font-bold">Recomendaciones para inventario</p>
          {tips.map((t, i) => (
            <p key={i} className={`card bg-white p-3 text-sm ${t.tone === "warn" ? "border-[#8a5a00]" : ""}`}>💡 {t.text}</p>
          ))}
          <p className="hint">Son sugerencias basadas en tus datos. El sistema nunca compra ni compromete dinero.</p>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Solicitudes" value={s.requests} />
        <Stat label="Clientes únicos" value={s.uniqueCustomers} />
        <Stat label="Localizados" value={s.located} />
        <Stat label="No localizados" value={s.notLocated} />
        <Stat label="Cotizaciones enviadas" value={s.quotesSent} />
        <Stat label="Cotizaciones aceptadas" value={`${s.quotesAccepted} (${pct(s.acceptRate)})`} />
        <Stat label="Compras pagadas" value={`${s.purchases} · ${s.buyers} cliente(s)`} />
        <Stat label="Conversión solicitud → compra" value={pct(s.conversion)} />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Columns title="Solicitudes por semana" items={byPeriod(filtered, "week", 12)} />
        <Columns title="Solicitudes por mes" items={byPeriod(filtered, "month", 12)} />
        <Bars title="Tallas más solicitadas" items={topCounts(filtered, (r) => (r.size ? `${r.size} ${r.size_system ?? ""}`.trim() : null))} />
        <Bars title="Categorías más buscadas" items={topCounts(filtered, (r) => r.category_id).map((c) => ({ ...c, label: catName(c.label) }))} />
        <Bars title="Marcas más solicitadas" items={topCounts(filtered, (r) => r.brand)} />
        <Bars title="Modelos más buscados" items={topCounts(filtered, (r) => r.model)} />
        <Bars title="Colores más solicitados" items={topCounts(filtered, (r) => r.color)} />
        <Bars title="Solicitudes por estado" items={topCounts(filtered, (r) => STATUS_LABEL[r.status], 15)} />
      </div>
    </div>
  );
}
