"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Empty, Loading, PageHeader, Segmented, StatusBadge } from "./ui";
import { dateTime, money } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { FlowStatus, Section } from "@/lib/types";

type Row = {
  id: string; code: string; section: Section; status: FlowStatus; customer_name: string; customer_email: string;
  total: number | null; requires_confirmation: boolean; created_at: string; source: string; order_items: { quantity: number }[];
};

const GROUPS: Record<string, FlowStatus[] | null> = {
  revisar: ["en_revision"],
  pago: ["pendiente_pago"],
  pagados: ["pagado", "en_preparacion"],
  transito: ["en_transito"],
  entregados: ["entregado"],
  cerrados: ["cancelado", "cerrado"],
  todos: null,
};

export default function OrderList() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [group, setGroup] = useState<keyof typeof GROUPS>("revisar");
  const [q, setQ] = useState("");

  useEffect(() => {
    supabaseBrowser()
      .from("orders")
      .select("id,code,section,status,customer_name,customer_email,total,requires_confirmation,created_at,source,order_items(quantity)")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data }) => setRows((data as unknown as Row[]) ?? []));
  }, []);

  const count = (k: string) => (rows ?? []).filter((r) => !GROUPS[k] || GROUPS[k]!.includes(r.status)).length;
  const visible = useMemo(() => {
    const st = GROUPS[group];
    const term = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => (!st || st.includes(r.status)) && (!term || `${r.code} ${r.customer_name} ${r.customer_email}`.toLowerCase().includes(term)));
  }, [rows, group, q]);

  return (
    <div>
      <PageHeader title="Pedidos" />
      <div className="mb-4 space-y-3">
        <Segmented
          value={group}
          onChange={setGroup}
          options={[
            { value: "revisar", label: `Por confirmar (${count("revisar")})` },
            { value: "pago", label: `Pendientes de pago (${count("pago")})` },
            { value: "pagados", label: `Pagados (${count("pagados")})` },
            { value: "transito", label: `En tránsito (${count("transito")})` },
            { value: "entregados", label: "Entregados" },
            { value: "cerrados", label: "Cancelados/cerrados" },
            { value: "todos", label: "Todos" },
          ]}
        />
        <input className="field max-w-xs" placeholder="Buscar: número, nombre, correo" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!rows ? (
        <Loading />
      ) : !visible.length ? (
        <Empty text="No hay pedidos en esta vista." />
      ) : (
        <ul className="space-y-2">
          {visible.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/pedidos/${o.id}`} className="card flex items-center gap-3 bg-white p-3 hover:border-[#0a0a0a]">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <b>{o.code}</b>
                    <span className="text-xs font-bold text-muted">{o.section.toUpperCase()} · {o.source === "propuesta" ? "Desde propuesta" : "Carrito"}</span>
                  </p>
                  <p className="truncate text-sm">{o.customer_name} · {o.order_items.reduce((a, b) => a + b.quantity, 0)} producto(s)</p>
                  <p className="text-xs text-muted">{dateTime(o.created_at)}</p>
                </div>
                <div className="text-right">
                  <StatusBadge status={o.status} />
                  <p className="mt-1 text-sm font-bold">{money(o.total) ?? "Por confirmar"}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
