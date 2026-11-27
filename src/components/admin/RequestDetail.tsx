"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AlternativeEditor, { type AltRow } from "./AlternativeEditor";
import { removeUnreferenced } from "./ImageManager";
import NotesPanel from "./NotesPanel";
import StatusChanger from "./StatusChanger";
import WhatsAppComposer, { siteUrl } from "./WhatsAppComposer";
import { PageHeader, StatusBadge, useLookups, useToast } from "./ui";
import Icon from "@/components/ui/Icon";
import { REQUEST_STATUSES } from "@/lib/constants";
import { dateTime, friendlyError, money, waLink } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { FlowStatus, Section } from "@/lib/types";

type Req = {
  id: string; code: string; public_token: string; section: Section; category_id: string | null; brand: string | null;
  model: string | null; description: string | null; size_system: string | null; size: string | null; color: string | null;
  notes: string | null; customer_name: string; customer_whatsapp: string; customer_email: string; status: FlowStatus;
  proposal_sent_at: string | null; customer_response: string | null; customer_response_at: string | null;
  customer_message: string | null; created_at: string; customer_key: string;
  request_images: { id: string; path: string; sort: number }[];
};

export default function RequestDetail({ id }: { id: string }) {
  const sb = supabaseBrowser();
  const toast = useToast();
  const { data: lk } = useLookups();
  const [r, setR] = useState<Req | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [alts, setAlts] = useState<AltRow[]>([]);
  const [others, setOthers] = useState<{ id: string; code: string; status: FlowStatus; created_at: string }[]>([]);
  const [orderLink, setOrderLink] = useState<{ code: string; token: string; id: string } | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);

  const loadAlts = useCallback(async () => {
    const { data } = await sb.from("alternatives").select("*, alternative_images(*)").eq("request_id", id).order("sort").order("created_at");
    setAlts((data as AltRow[]) ?? []);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    const { data } = await sb.from("requests").select("*, request_images(id,path,sort)").eq("id", id).maybeSingle();
    if (!data) return;
    const req = data as Req;
    setR(req);
    const paths = [...req.request_images].sort((a, b) => a.sort - b.sort).map((i) => i.path);
    if (paths.length) {
      const { data: signed } = await sb.storage.from("solicitudes").createSignedUrls(paths, 3600);
      setPhotos((signed ?? []).map((s) => s.signedUrl).filter(Boolean) as string[]);
    }
    const [{ data: o }, { data: ord }] = await Promise.all([
      sb.from("requests").select("id,code,status,created_at").eq("customer_key", req.customer_key).neq("id", id).order("created_at", { ascending: false }).limit(10),
      sb.from("orders").select("id,code,public_token").eq("request_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    setOthers(o ?? []);
    setOrderLink(ord ? { code: ord.code, token: ord.public_token, id: ord.id } : null);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
    loadAlts();
  }, [load, loadAlts]);

  async function addAlt() {
    const { error } = await sb.from("alternatives").insert({
      request_id: id, sort: alts.length + 1, size: r?.size ?? null, size_system: r?.size_system ?? null, color: r?.color ?? null,
      brand: r?.brand ?? null, model: r?.model ?? null,
    });
    if (error) return toast(friendlyError(error), "bad");
    if (r?.status === "nueva_solicitud" || r?.status === "en_revision") {
      await sb.rpc("admin_set_status", { p_entity: "request", p_id: id, p_status: "consultando_proveedor", p_note_public: "Estamos consultando con nuestros proveedores." });
      load();
    }
    loadAlts();
  }

  async function deleteAlt(a: AltRow) {
    if (!confirm("¿Eliminar esta alternativa?")) return;
    const paths = (a.alternative_images ?? []).map((i) => i.path);
    const { error } = await sb.from("alternatives").delete().eq("id", a.id);
    if (error) return toast(friendlyError(error), "bad");
    await removeUnreferenced("alternative_images", "propuestas", paths);
    loadAlts();
  }

  async function move(i: number, dir: -1 | 1) {
    const next = [...alts];
    const [x] = next.splice(i, 1);
    next.splice(i + dir, 0, x);
    setAlts(next);
    await sb.rpc("admin_reorder", { p_table: "alternatives", p_ids: next.map((a) => a.id) });
  }

  async function sendProposal() {
    const visible = alts.filter((a) => a.visible);
    if (!visible.length) return toast("Marca al menos una alternativa como visible para el cliente", "bad");
    if (visible.some((a) => !a.name || a.final_price === null)) {
      if (!confirm("Hay alternativas visibles sin nombre o sin precio. ¿Enviar de todos modos?")) return;
    }
    const { error } = await sb.rpc("admin_set_status", {
      p_entity: "request", p_id: id, p_status: "cotizacion_enviada",
      p_note_public: "Te enviamos opciones. Revisa la propuesta y dinos cuál te interesa.",
    });
    if (error) return toast(friendlyError(error), "bad");
    toast("Propuesta publicada para el cliente");
    load();
  }

  async function createOrder(a: AltRow) {
    const ship = prompt("Costo de envío para este pedido en MXN (escribe 0 si está incluido):", "0");
    if (ship === null) return;
    const shipping = Number(ship.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(shipping)) return toast("Revisa el costo de envío", "bad");
    const { data, error } = await sb.rpc("admin_order_from_alternative", { p_alternative: a.id, p_shipping: shipping });
    if (error) return toast(friendlyError(error), "bad");
    toast(`Pedido ${data.code} creado`);
    load();
  }

  if (!r || !lk) return <div className="skeleton h-96 rounded-card" />;
  const cat = lk.categories.find((c) => c.id === r.category_id);
  const link = `${siteUrl()}/${r.section}/solicitud/${r.public_token}`;
  const visibleAlts = alts.filter((a) => a.visible);
  const firstName = r.customer_name.split(" ")[0];
  const proposalText = [
    `Hola ${firstName}, gracias por tu solicitud ${r.code}.`,
    visibleAlts.length ? `Encontramos ${visibleAlts.length} opción(es) para ti:` : "",
    ...visibleAlts.map((a, i) => `${i + 1}. ${a.name || "Opción"}${a.size ? ` · Talla ${a.size} ${a.size_system ?? ""}` : ""}${a.color ? ` · ${a.color}` : ""}${a.final_price !== null ? ` · ${money(a.final_price)}` : ""}${a.lead_time ? ` · ${a.lead_time}` : ""}`),
    "",
    `Mira las fotos y elige aquí: ${link}`,
  ].filter((l, i, arr) => l !== "" || arr[i - 1] !== "").join("\n");
  const interested = alts.find((a) => a.customer_choice === "interesado");

  return (
    <div>
      <PageHeader title={`Solicitud ${r.code}`} subtitle={`${r.section.toUpperCase()} · ${dateTime(r.created_at)}`} back="/admin/solicitudes" actions={<StatusBadge status={r.status} />} />

      {r.customer_response && (
        <div className={`card mb-5 border-2 p-4 ${r.customer_response === "interesado" ? "border-[#1f7a3d]" : "border-[#8a5a00]"} bg-white`}>
          <p className="font-black">
            {r.customer_response === "interesado" ? "⭐ Al cliente le interesa una opción" : r.customer_response === "mas_info" ? "❓ El cliente pidió más información" : "El cliente indicó que ninguna opción le interesa"}
          </p>
          {r.customer_message && <p className="mt-1 whitespace-pre-line text-sm">“{r.customer_message}”</p>}
          <p className="mt-1 text-xs text-muted">{dateTime(r.customer_response_at)}</p>
          {interested && !orderLink && (
            <button className="btn btn-primary mt-3" onClick={() => createOrder(interested)}>Crear pedido para que pague “{interested.name}”</button>
          )}
        </div>
      )}
      {orderLink && (
        <Link href={`/admin/pedidos/${orderLink.id}`} className="card mb-5 flex items-center justify-between bg-white p-4 hover:border-[#0a0a0a]">
          <span className="font-bold">Pedido {orderLink.code} creado a partir de esta solicitud</span>
          <Icon name="arrow" />
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <section className="card bg-white p-4">
            <p className="mb-3 font-bold">Fotos del cliente ({photos.length})</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((src, i) => (
                <button key={i} type="button" onClick={() => setZoom(src)} className="aspect-square overflow-hidden rounded-ui bg-surface-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Foto ${i + 1} del cliente`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </section>

          <section className="card grid gap-2 bg-white p-4 text-sm sm:grid-cols-2">
            <p><span className="text-muted">Categoría:</span> <b>{cat?.name ?? "—"}</b></p>
            <p><span className="text-muted">Marca:</span> <b>{r.brand ?? "—"}</b></p>
            <p><span className="text-muted">Modelo:</span> <b>{r.model ?? "—"}</b></p>
            <p><span className="text-muted">Talla:</span> <b>{r.size ? `${r.size} ${r.size_system ?? ""}` : "—"}</b></p>
            <p><span className="text-muted">Color:</span> <b>{r.color ?? "—"}</b></p>
            {r.description && <p className="sm:col-span-2"><span className="text-muted">Descripción:</span> {r.description}</p>}
            {r.notes && <p className="sm:col-span-2"><span className="text-muted">Observaciones:</span> {r.notes}</p>}
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-lg font-black">Alternativas</p>
                <p className="hint">Consulta al proveedor y agrega aquí las opciones que encontraste. Solo las visibles llegan al cliente.</p>
              </div>
              <button className="btn btn-primary" onClick={addAlt}><Icon name="plus" size={18} /> Agregar alternativa</button>
            </div>
            <div className="space-y-3">
              {alts.map((a, i) => (
                <AlternativeEditor key={a.id} alt={a} index={i} lk={lk} onSaved={loadAlts} onDelete={() => deleteAlt(a)} onMove={(d) => move(i, d)} isFirst={i === 0} isLast={i === alts.length - 1} />
              ))}
              {!alts.length && <p className="card bg-white p-4 text-sm text-muted">Aún no agregas alternativas.</p>}
            </div>
            {alts.length > 0 && (
              <div className="card mt-4 space-y-3 bg-white p-4">
                <p className="font-bold">Propuesta para el cliente</p>
                <p className="text-sm text-muted">
                  {r.proposal_sent_at ? `Publicada el ${dateTime(r.proposal_sent_at)}. Los cambios en alternativas visibles se reflejan al instante.` : "Cuando estés listo, publica la propuesta. El cliente verá solo las alternativas visibles."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {!r.proposal_sent_at && <button className="btn btn-primary" onClick={sendProposal}>Publicar propuesta</button>}
                  <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><Icon name="external" size={16} /> Ver como cliente</a>
                </div>
                {r.proposal_sent_at && <WhatsAppComposer phone={r.customer_whatsapp} text={proposalText} title="Enviar la propuesta por WhatsApp" />}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="card space-y-2 bg-white p-4 text-sm">
            <p className="font-bold">Cliente</p>
            <p className="text-base font-bold">{r.customer_name}</p>
            <a className="flex items-center gap-2 underline" href={waLink(r.customer_whatsapp, `Hola ${firstName}, te escribimos de HYPE por tu solicitud ${r.code}.`)} target="_blank" rel="noopener noreferrer">
              <Icon name="whatsapp" size={16} /> {r.customer_whatsapp}
            </a>
            <a className="block underline" href={`mailto:${r.customer_email}`}>{r.customer_email}</a>
            {others.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-bold text-muted">Otras solicitudes de este cliente</p>
                <ul className="mt-1 space-y-1">
                  {others.map((o) => (
                    <li key={o.id}><Link href={`/admin/solicitudes/${o.id}`} className="underline">{o.code}</Link> <StatusBadge status={o.status} /></li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <StatusChanger key={r.status} entity="request" id={r.id} current={r.status} options={REQUEST_STATUSES} onChanged={load} />
          <NotesPanel entity="request" id={r.id} />
        </div>
      </div>

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2" role="dialog" aria-modal="true" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="Foto del cliente" className="max-h-full max-w-full object-contain" />
          <button className="absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white" aria-label="Cerrar"><Icon name="close" /></button>
        </div>
      )}
    </div>
  );
}
