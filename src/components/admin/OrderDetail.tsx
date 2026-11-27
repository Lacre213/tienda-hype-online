"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import NotesPanel from "./NotesPanel";
import StatusChanger from "./StatusChanger";
import WhatsAppComposer, { siteUrl } from "./WhatsAppComposer";
import { PageHeader, StatusBadge, useToast } from "./ui";
import Icon from "@/components/ui/Icon";
import { AVAILABILITY_LABEL, ORDER_STATUSES } from "@/lib/constants";
import { dateTime, friendlyError, money, publicImage, waLink } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Availability, FlowStatus, Section } from "@/lib/types";

type Item = {
  id: string; name: string; brand: string | null; size: string | null; size_system: string | null; color: string | null;
  quantity: number; unit_price: number | null; availability: Availability | null; image_path: string | null; alternative_id: string | null; product_id: string | null;
};
type Order = {
  id: string; code: string; public_token: string; section: Section; status: FlowStatus; source: string; request_id: string | null;
  customer_name: string; customer_whatsapp: string; customer_email: string; requires_confirmation: boolean;
  subtotal: number | null; shipping: number | null; total: number | null; shipping_address: string | null;
  delivery_info: string | null; customer_notes: string | null; created_at: string; order_items: Item[];
};
type Payment = { id: string; status: string | null; amount: number | null; method: string | null; payment_id: string | null; created_at: string; updated_at: string };

const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(/[^0-9.]/g, "")));

export default function OrderDetail({ id }: { id: string }) {
  const sb = supabaseBrowser();
  const toast = useToast();
  const [o, setO] = useState<Order | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [shipping, setShipping] = useState("");
  const [delivery, setDelivery] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data }, { data: pays }] = await Promise.all([
      sb.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle(),
      sb.from("payments").select("id,status,amount,method,payment_id,created_at,updated_at").eq("order_id", id).order("created_at", { ascending: false }),
    ]);
    if (!data) return;
    const ord = data as Order;
    setO(ord);
    setPayments(pays ?? []);
    setPrices(Object.fromEntries(ord.order_items.map((i) => [i.id, i.unit_price === null ? "" : String(i.unit_price)])));
    setShipping(ord.shipping === null ? "" : String(ord.shipping));
    setDelivery(ord.delivery_info ?? "");
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  if (!o) return <div className="skeleton h-96 rounded-card" />;

  const subtotal = o.order_items.every((i) => num(prices[i.id] ?? "") !== null)
    ? o.order_items.reduce((a, i) => a + (num(prices[i.id])! * i.quantity), 0)
    : null;
  const ship = num(shipping);
  const total = subtotal !== null && ship !== null ? subtotal + ship : null;
  const link = `${siteUrl()}/${o.section}/pedido/${o.public_token}`;
  const firstName = o.customer_name.split(" ")[0];
  const editable = ["en_revision", "pendiente_pago"].includes(o.status);

  async function saveAmounts(confirmAndRequestPayment: boolean) {
    if (!o) return;
    if (confirmAndRequestPayment && total === null) return toast("Completa todos los precios y el envío", "bad");
    setBusy(true);
    for (const i of o.order_items) {
      const v = num(prices[i.id] ?? "");
      if (v !== i.unit_price) {
        const { error } = await sb.from("order_items").update({ unit_price: v, ...(confirmAndRequestPayment ? { availability: "confirmada" } : {}) }).eq("id", i.id);
        if (error) { setBusy(false); return toast(friendlyError(error), "bad"); }
      } else if (confirmAndRequestPayment) {
        await sb.from("order_items").update({ availability: "confirmada" }).eq("id", i.id);
      }
    }
    const { error } = await sb.from("orders").update({
      subtotal, shipping: ship, total, ...(confirmAndRequestPayment ? { requires_confirmation: false } : {}),
    }).eq("id", o.id);
    if (error) { setBusy(false); return toast(friendlyError(error), "bad"); }
    if (confirmAndRequestPayment) {
      await sb.rpc("admin_set_status", {
        p_entity: "order", p_id: o.id, p_status: "pendiente_pago",
        p_note_public: `Confirmamos disponibilidad y precio. Total: ${money(total)}. Ya puedes realizar el pago.`,
      });
    }
    setBusy(false);
    toast(confirmAndRequestPayment ? "Pedido confirmado. Ya puede pagarlo." : "Importes guardados");
    load();
  }

  async function saveDelivery() {
    const { error } = await sb.from("orders").update({ delivery_info: delivery.trim() || null }).eq("id", o!.id);
    if (error) return toast(friendlyError(error), "bad");
    toast("Información de entrega guardada");
    load();
  }

  const waText =
    o.status === "pendiente_pago"
      ? `Hola ${firstName}, tu pedido ${o.code} está listo. Total: ${money(o.total) ?? "por confirmar"}.\nPuedes verlo y pagarlo aquí: ${link}`
      : o.status === "en_transito"
        ? `Hola ${firstName}, tu pedido ${o.code} va en camino.${o.delivery_info ? `\n${o.delivery_info}` : ""}\nSeguimiento: ${link}`
        : `Hola ${firstName}, te escribimos de HYPE sobre tu pedido ${o.code}.\nPuedes consultarlo aquí: ${link}`;

  return (
    <div>
      <PageHeader title={`Pedido ${o.code}`} subtitle={`${o.section.toUpperCase()} · ${dateTime(o.created_at)} · ${o.source === "propuesta" ? "Desde propuesta" : "Desde carrito"}`} back="/admin/pedidos" actions={<StatusBadge status={o.status} />} />
      {o.requires_confirmation && o.status === "en_revision" && (
        <div className="card mb-5 border-2 border-[#8a5a00] bg-white p-4 text-sm">
          <p className="font-black">Este pedido necesita tu confirmación</p>
          <p className="mt-1 text-muted">Consulta disponibilidad con tu proveedor, ajusta precios y envío, y presiona “Confirmar y pedir pago”. El cliente no puede pagar hasta entonces.</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <section className="card bg-white">
            <ul className="divide-y divide-line">
              {o.order_items.map((i) => {
                const src = publicImage(i.alternative_id ? "propuestas" : "catalogo", i.image_path);
                return (
                  <li key={i.id} className="flex gap-3 p-3">
                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded-ui bg-surface-2">
                      {src && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-bold">{i.brand ? `${i.brand} · ` : ""}{i.name}</p>
                      <p className="text-muted">{[i.size && `Talla ${i.size} ${i.size_system ?? ""}`, i.color, `x${i.quantity}`].filter(Boolean).join(" · ")}</p>
                      {i.availability && <p className="text-xs font-bold text-muted">{AVAILABILITY_LABEL[i.availability]}</p>}
                      {i.product_id && <Link href={`/admin/catalogo/${i.product_id}`} className="text-xs underline">Ver publicación</Link>}
                    </div>
                    <div className="w-28 shrink-0">
                      <label className="text-[11px] text-muted" htmlFor={`p-${i.id}`}>Precio unitario</label>
                      <input id={`p-${i.id}`} className="field min-h-10 py-1 text-sm" inputMode="decimal" disabled={!editable} value={prices[i.id] ?? ""} onChange={(e) => setPrices((p) => ({ ...p, [i.id]: e.target.value }))} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="space-y-2 border-t border-line p-3 text-sm">
              <div className="flex items-center justify-between"><span className="text-muted">Subtotal</span><b>{money(subtotal) ?? "Incompleto"}</b></div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-muted" htmlFor="ship">Envío (MXN)</label>
                <input id="ship" className="field min-h-10 w-32 py-1 text-sm" inputMode="decimal" disabled={!editable} value={shipping} onChange={(e) => setShipping(e.target.value)} placeholder="0 = incluido" />
              </div>
              <div className="flex items-center justify-between text-base"><span className="font-bold">Total</span><b>{money(total) ?? "Incompleto"}</b></div>
              {editable && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button className="btn btn-ghost min-h-10 text-sm" disabled={busy} onClick={() => saveAmounts(false)}>Guardar importes</button>
                  {o.status === "en_revision" && <button className="btn btn-primary min-h-10 text-sm" disabled={busy} onClick={() => saveAmounts(true)}>Confirmar y pedir pago</button>}
                </div>
              )}
            </div>
          </section>

          <section className="card space-y-3 bg-white p-4">
            <p className="font-bold">Entrega</p>
            {o.shipping_address && <p className="whitespace-pre-line text-sm"><span className="text-muted">Dirección:</span> {o.shipping_address}</p>}
            {o.customer_notes && <p className="whitespace-pre-line text-sm"><span className="text-muted">Notas del cliente:</span> {o.customer_notes}</p>}
            <label className="label" htmlFor="deliv">Información de envío para el cliente (paquetería, guía…)</label>
            <textarea id="deliv" className="field min-h-20" value={delivery} onChange={(e) => setDelivery(e.target.value)} />
            <button className="btn btn-ghost min-h-10 text-sm" onClick={saveDelivery}>Guardar entrega</button>
          </section>

          <section className="card bg-white p-4">
            <p className="font-bold">Pagos</p>
            {!payments.length ? (
              <p className="mt-1 text-sm text-muted">Sin pagos registrados. Los pagos con Mercado Pago aparecen aquí automáticamente cuando se confirman.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex justify-between rounded-ui bg-surface-2 px-3 py-2">
                    <span>{p.payment_id ? `#${p.payment_id}` : "Preferencia"} · {p.method ?? ""} · <b>{p.status}</b></span>
                    <span>{money(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <WhatsAppComposer phone={o.customer_whatsapp} text={waText} />
        </div>

        <div className="space-y-5">
          <section className="card space-y-2 bg-white p-4 text-sm">
            <p className="font-bold">Cliente</p>
            <p className="text-base font-bold">{o.customer_name}</p>
            <a className="flex items-center gap-2 underline" href={waLink(o.customer_whatsapp, `Hola ${firstName}`)} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={16} /> {o.customer_whatsapp}</a>
            <a className="block underline" href={`mailto:${o.customer_email}`}>{o.customer_email}</a>
            {o.request_id && <Link href={`/admin/solicitudes/${o.request_id}`} className="block underline">Ver solicitud original</Link>}
            <a href={link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 underline"><Icon name="external" size={14} /> Ver como cliente</a>
          </section>
          <StatusChanger key={o.status} entity="order" id={o.id} current={o.status} options={ORDER_STATUSES} onChanged={load} />
          <NotesPanel entity="order" id={o.id} />
        </div>
      </div>
    </div>
  );
}
