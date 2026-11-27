"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Empty, Loading, PageHeader, Segmented, StatusBadge } from "./ui";
import { costSummary } from "./AlternativeEditor";
import { dateShort, money } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { FlowStatus } from "@/lib/types";

type Row = {
  id: string; name: string; final_price: number | null; supplier_price: number | null; intl_shipping: number | null;
  other_costs: number | null; visible: boolean; quote_expires_at: string | null; customer_choice: string | null;
  supplier_name: string | null; lead_time: string | null; created_at: string;
  requests: { id: string; code: string; status: FlowStatus; customer_name: string; proposal_sent_at: string | null } | null;
};

export default function QuotesList() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [view, setView] = useState<"todas" | "enviadas" | "aceptadas" | "vencidas">("todas");

  useEffect(() => {
    supabaseBrowser()
      .from("alternatives")
      .select("id,name,final_price,supplier_price,intl_shipping,other_costs,visible,quote_expires_at,customer_choice,supplier_name,lead_time,created_at,requests(id,code,status,customer_name,proposal_sent_at)")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data }) => setRows((data as unknown as Row[]) ?? []));
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const visible = useMemo(
    () =>
      (rows ?? []).filter((r) => {
        if (view === "enviadas") return r.visible && !!r.requests?.proposal_sent_at;
        if (view === "aceptadas") return r.customer_choice === "interesado";
        if (view === "vencidas") return !!r.quote_expires_at && r.quote_expires_at < today;
        return true;
      }),
    [rows, view, today],
  );

  const totals = visible.reduce(
    (acc, r) => {
      const c = costSummary(r);
      if (r.final_price !== null) {
        acc.sales += r.final_price;
        acc.profit += c.profit ?? 0;
      }
      acc.cost += c.cost;
      return acc;
    },
    { sales: 0, cost: 0, profit: 0 },
  );

  return (
    <div>
      <PageHeader title="Cotizaciones" subtitle="Todas las alternativas que preparaste, con sus costos y ganancias. Solo tú ves esta información." />
      <Segmented value={view} onChange={setView} options={[{ value: "todas", label: "Todas" }, { value: "enviadas", label: "Enviadas" }, { value: "aceptadas", label: "Aceptadas" }, { value: "vencidas", label: "Vencidas" }]} />

      <div className="my-4 grid grid-cols-3 gap-2">
        <div className="card bg-white p-3"><p className="text-xs text-muted">Precio total</p><p className="text-lg font-black">{money(totals.sales)}</p></div>
        <div className="card bg-white p-3"><p className="text-xs text-muted">Costo total</p><p className="text-lg font-black">{money(totals.cost)}</p></div>
        <div className="card bg-white p-3"><p className="text-xs text-muted">Ganancia estimada</p><p className="text-lg font-black">{money(totals.profit)}</p></div>
      </div>

      {!rows ? (
        <Loading />
      ) : !visible.length ? (
        <Empty text="No hay cotizaciones en esta vista." />
      ) : (
        <ul className="space-y-2">
          {visible.map((r) => {
            const c = costSummary(r);
            return (
              <li key={r.id}>
                <Link href={`/admin/solicitudes/${r.requests?.id}`} className="card block bg-white p-3 hover:border-[#0a0a0a]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">{r.name || "Sin nombre"} <span className="text-xs font-normal text-muted">· {r.requests?.code} · {r.requests?.customer_name}</span></p>
                    {r.requests && <StatusBadge status={r.requests.status} />}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-5">
                    <span><span className="text-muted">Precio:</span> <b>{money(r.final_price) ?? "—"}</b></span>
                    <span><span className="text-muted">Costo:</span> <b>{money(c.cost)}</b></span>
                    <span><span className="text-muted">Ganancia:</span> <b className={c.profit !== null && c.profit < 0 ? "text-bad" : ""}>{c.profit !== null ? money(c.profit) : "—"}</b></span>
                    <span><span className="text-muted">Margen:</span> <b>{c.margin !== null ? `${c.margin.toFixed(1)}%` : "—"}</b></span>
                    <span><span className="text-muted">Vence:</span> <b className={r.quote_expires_at && r.quote_expires_at < today ? "text-bad" : ""}>{r.quote_expires_at ? dateShort(r.quote_expires_at) : "—"}</b></span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {r.visible ? "Visible para el cliente" : "Oculta"}{r.supplier_name ? ` · Proveedor: ${r.supplier_name}` : ""}
                    {r.customer_choice === "interesado" ? " · ⭐ Aceptada por el cliente" : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
