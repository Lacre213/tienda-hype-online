import type { FlowStatus, Section } from "./types";

export type StatRequest = {
  id: string; code: string; section: Section; category_id: string | null; brand: string | null; model: string | null;
  size: string | null; size_system: string | null; color: string | null; status: FlowStatus; located: boolean | null;
  created_at: string; customer_key: string; proposal_sent_at: string | null; customer_response: string | null;
};
export type StatOrder = { id: string; section: Section; status: FlowStatus; created_at: string; customer_key: string; request_id: string | null; total: number | null };

export const PAID: FlowStatus[] = ["pagado", "en_preparacion", "en_transito", "entregado"];

const norm = (s: string | null) => (s ?? "").trim().toLowerCase();

/** Agrupa y cuenta, conservando la forma original más frecuente para mostrar. */
export function topCounts<T>(rows: T[], key: (r: T) => string | null, limit = 10) {
  const map = new Map<string, { label: string; count: number }>();
  rows.forEach((r) => {
    const raw = key(r);
    if (!raw || !raw.trim()) return;
    const k = norm(raw);
    const cur = map.get(k);
    if (cur) cur.count++;
    else map.set(k, { label: raw.trim(), count: 1 });
  });
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

function weekStart(d: Date) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // lunes = 0
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}

export function byPeriod(rows: { created_at: string }[], unit: "week" | "month", count: number) {
  const now = new Date();
  const buckets: { label: string; start: Date; count: number }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    let start: Date;
    if (unit === "week") {
      start = weekStart(now);
      start.setDate(start.getDate() - i * 7);
    } else {
      start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    }
    const label = unit === "week"
      ? start.toLocaleDateString("es-MX", { day: "numeric", month: "short" })
      : start.toLocaleDateString("es-MX", { month: "short", year: "2-digit" });
    buckets.push({ label, start, count: 0 });
  }
  rows.forEach((r) => {
    const t = new Date(r.created_at).getTime();
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (t >= buckets[i].start.getTime()) {
        buckets[i].count++;
        break;
      }
    }
  });
  return buckets;
}

export function summary(reqs: StatRequest[], orders: StatOrder[]) {
  const uniqueCustomers = new Set(reqs.map((r) => r.customer_key)).size;
  const located = reqs.filter((r) => r.located === true).length;
  const notLocated = reqs.filter((r) => r.located === false || r.status === "sin_disponibilidad").length;
  const quotesSent = reqs.filter((r) => r.proposal_sent_at).length;
  const quotesAccepted = reqs.filter((r) => r.proposal_sent_at && r.customer_response === "interesado").length;
  const reqIds = new Set(reqs.map((r) => r.id));
  const paidFromRequests = new Set(orders.filter((o) => o.request_id && reqIds.has(o.request_id) && PAID.includes(o.status)).map((o) => o.request_id)).size;
  const paidOrders = orders.filter((o) => PAID.includes(o.status));
  const buyers = new Set(paidOrders.map((o) => o.customer_key)).size;
  return {
    requests: reqs.length,
    uniqueCustomers,
    located,
    notLocated,
    quotesSent,
    quotesAccepted,
    acceptRate: quotesSent ? (quotesAccepted / quotesSent) * 100 : null,
    purchases: paidOrders.length,
    buyers,
    conversion: reqs.length ? (paidFromRequests / reqs.length) * 100 : null,
  };
}

/** Recomendaciones basadas solo en datos reales. Nunca compran ni comprometen dinero. */
export function alerts(all: StatRequest[], categoryName: (id: string | null) => string) {
  const out: { text: string; tone: "info" | "warn" }[] = [];
  const now = Date.now();
  const d30 = now - 30 * 864e5;
  const d60 = now - 60 * 864e5;
  const last30 = all.filter((r) => new Date(r.created_at).getTime() >= d30);
  const prev30 = all.filter((r) => { const t = new Date(r.created_at).getTime(); return t >= d60 && t < d30; });

  topCounts(last30, (r) => (r.size ? `${r.size} ${r.size_system ?? ""}`.trim() : null), 3)
    .filter((s) => s.count >= 5)
    .forEach((s) => out.push({ text: `La talla ${s.label} se ha solicitado ${s.count} veces durante los últimos 30 días.`, tone: "info" }));

  const catNow = topCounts(last30, (r) => r.category_id, 20);
  catNow.forEach((c) => {
    const before = prev30.filter((r) => norm(r.category_id) === norm(c.label)).length;
    if (c.count >= 5 && c.count >= before * 1.3 && c.count > before) {
      out.push({ text: `La categoría ${categoryName(c.label)} está creciendo en solicitudes: ${c.count} en los últimos 30 días contra ${before} en los 30 anteriores.`, tone: "info" });
    }
  });

  const noStock = all.filter((r) => r.status === "sin_disponibilidad" || r.located === false);
  topCounts(noStock, (r) => [r.brand, r.model].filter(Boolean).join(" ") || null, 3)
    .filter((m) => m.count >= 3)
    .forEach((m) => out.push({ text: `El modelo ${m.label} tiene ${m.count} solicitudes sin disponibilidad. Podría convenir buscar otro proveedor o considerarlo para inventario.`, tone: "warn" }));

  topCounts(last30, (r) => [r.brand, r.model].filter(Boolean).join(" ") || null, 3)
    .filter((m) => m.count >= 5)
    .forEach((m) => out.push({ text: `${m.label} se ha solicitado ${m.count} veces en los últimos 30 días.`, tone: "info" }));

  return out;
}

export function toCSV(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
