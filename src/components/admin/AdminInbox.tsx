"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Empty, PageHeader, Segmented, StatusBadge, useToast } from "./ui";
import NotesPanel from "./NotesPanel";
import Icon from "@/components/ui/Icon";
import { dateTime, friendlyError, publicImage, waLink } from "@/lib/format";
import { uploadOptimized, validateImageFile } from "@/lib/images";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { FlowStatus } from "@/lib/types";

type Conv = {
  id: string; customer_name: string | null; customer_contact: string | null; customer_email: string | null;
  section: string | null; needs_human: boolean; status: "abierta" | "pendiente" | "atendida"; unread_admin: number;
  last_message_at: string; created_at: string;
};
type Msg = { id: string; sender: "cliente" | "admin" | "bot"; body: string | null; image_path: string | null; created_at: string };

export default function AdminInbox() {
  const sb = supabaseBrowser();
  const toast = useToast();
  const [convs, setConvs] = useState<Conv[] | null>(null);
  const [filter, setFilter] = useState<"pendiente" | "todas" | "atendida">("pendiente");
  const [q, setQ] = useState("");
  const [current, setCurrent] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [related, setRelated] = useState<{ requests: { id: string; code: string; status: FlowStatus }[]; orders: { id: string; code: string; status: FlowStatus }[] }>({ requests: [], orders: [] });
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const loadConvs = useCallback(async () => {
    const { data } = await sb.from("conversations").select("*").order("last_message_at", { ascending: false }).limit(300);
    setConvs((data as Conv[]) ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadThread = useCallback(async (id: string) => {
    const { data } = await sb.from("messages").select("*").eq("conversation_id", id).order("created_at");
    setMsgs((data as Msg[]) ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadConvs();
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      loadConvs();
      if (current) loadThread(current);
    }, 10000);
    return () => clearInterval(t);
  }, [loadConvs, loadThread, current]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [msgs.length]);

  const conv = convs?.find((c) => c.id === current) ?? null;

  async function open(c: Conv) {
    setCurrent(c.id);
    loadThread(c.id);
    if (c.unread_admin) {
      await sb.from("conversations").update({ unread_admin: 0 }).eq("id", c.id);
      loadConvs();
    }
    const email = c.customer_email?.toLowerCase();
    const contact = c.customer_contact?.replace(/[^0-9+]/g, "");
    const reqQ = sb.from("requests").select("id,code,status").order("created_at", { ascending: false }).limit(10);
    const ordQ = sb.from("orders").select("id,code,status").order("created_at", { ascending: false }).limit(10);
    const orFilter = [email && `customer_key.eq.${email}`, contact && `customer_whatsapp.ilike.%${contact.slice(-8)}%`].filter(Boolean).join(",");
    if (orFilter) {
      const [r, o] = await Promise.all([reqQ.or(orFilter), ordQ.or(orFilter)]);
      setRelated({ requests: r.data ?? [], orders: o.data ?? [] });
    } else setRelated({ requests: [], orders: [] });
  }

  async function send(body: string | null, image_path: string | null = null) {
    if (!current || (!body?.trim() && !image_path)) return;
    setSending(true);
    const { error } = await sb.from("messages").insert({ conversation_id: current, sender: "admin", body: body?.trim() || null, image_path });
    if (!error) await sb.from("conversations").update({ last_message_at: new Date().toISOString(), needs_human: true }).eq("id", current);
    setSending(false);
    if (error) return toast(friendlyError(error), "bad");
    setText("");
    loadThread(current);
    loadConvs();
  }

  async function sendPhoto(f: File | undefined) {
    if (!f || !current) return;
    const err = validateImageFile(f);
    if (err) return toast(err, "bad");
    setSending(true);
    try {
      const up = await uploadOptimized("propuestas", `chat/${current}`, f);
      await send(null, up.path);
    } catch (e) {
      toast(friendlyError(e), "bad");
    }
    setSending(false);
  }

  async function setStatus(status: Conv["status"]) {
    if (!current) return;
    await sb.from("conversations").update({ status }).eq("id", current);
    toast(status === "atendida" ? "Marcada como atendida" : "Marcada como pendiente");
    loadConvs();
  }

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (convs ?? []).filter(
      (c) =>
        (filter === "todas" || (filter === "pendiente" ? c.status !== "atendida" && (c.needs_human || c.unread_admin > 0 || c.status === "pendiente") : c.status === "atendida")) &&
        (!term || `${c.customer_name} ${c.customer_contact} ${c.customer_email}`.toLowerCase().includes(term)),
    );
  }, [convs, filter, q]);

  return (
    <div>
      <PageHeader title="Mensajes" subtitle="Conversaciones de atención al cliente." />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className={`${current ? "hidden lg:block" : ""}`}>
          <Segmented value={filter} onChange={setFilter} options={[{ value: "pendiente", label: "Pendientes" }, { value: "todas", label: "Todas" }, { value: "atendida", label: "Atendidas" }]} />
          <input className="field mt-3" placeholder="Buscar conversación" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="mt-3 space-y-2">
            {visible.map((c) => (
              <li key={c.id}>
                <button onClick={() => open(c)} className={`card w-full bg-white p-3 text-left hover:border-[#0a0a0a] ${current === c.id ? "border-[#0a0a0a]" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <b className="truncate">{c.customer_name ?? "Cliente"}</b>
                    {c.unread_admin > 0 && <span className="rounded-full bg-bad px-2 py-0.5 text-xs font-bold text-white">{c.unread_admin}</span>}
                  </div>
                  <p className="truncate text-xs text-muted">{c.customer_contact} · {c.section?.toUpperCase() ?? ""}</p>
                  <p className="text-xs text-muted">{dateTime(c.last_message_at)} · {c.status === "atendida" ? "Atendida" : c.needs_human ? "Espera respuesta humana" : "Atendida por el bot"}</p>
                </button>
              </li>
            ))}
            {convs && !visible.length && <Empty text="No hay conversaciones aquí." />}
          </ul>
        </div>

        {conv ? (
          <div className="space-y-4">
            <div className="card flex h-[70vh] min-h-[420px] flex-col overflow-hidden bg-white">
              <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
                <button className="flex h-10 w-10 items-center justify-center lg:hidden" onClick={() => setCurrent(null)} aria-label="Volver"><Icon name="back" /></button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{conv.customer_name}</p>
                  <p className="truncate text-xs text-muted">{conv.customer_contact} {conv.customer_email ? `· ${conv.customer_email}` : ""}</p>
                </div>
                {conv.customer_contact && (
                  <a href={waLink(conv.customer_contact, `Hola ${conv.customer_name?.split(" ")[0] ?? ""}`)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost min-h-9 px-3 text-xs"><Icon name="whatsapp" size={14} /> WhatsApp</a>
                )}
                {conv.status !== "atendida" ? (
                  <button className="btn btn-primary min-h-9 px-3 text-xs" onClick={() => setStatus("atendida")}><Icon name="check" size={14} /> Atendida</button>
                ) : (
                  <button className="btn btn-ghost min-h-9 px-3 text-xs" onClick={() => setStatus("pendiente")}>Marcar pendiente</button>
                )}
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto bg-[#fafafa] p-3">
                {msgs.map((m) => (
                  <div key={m.id} className={`flex ${m.sender === "cliente" ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[85%] rounded-card px-3 py-2 text-sm ${m.sender === "cliente" ? "bg-white shadow-sm" : m.sender === "bot" ? "bg-[#ececec]" : "bg-[#0a0a0a] text-white"}`}>
                      <p className="text-[10px] font-bold uppercase opacity-60">{m.sender === "cliente" ? "Cliente" : m.sender === "bot" ? "Bot" : "Tú"}</p>
                      {m.image_path && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={publicImage("propuestas", m.image_path)!} alt="" className="my-1 max-h-60 rounded-ui" />
                      )}
                      {m.body && <p className="whitespace-pre-line">{m.body}</p>}
                      <p className="mt-0.5 text-[10px] opacity-60">{dateTime(m.created_at)}</p>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-line p-3">
                <button type="button" className="btn btn-ghost shrink-0 px-3" onClick={() => fileRef.current?.click()} aria-label="Enviar foto" disabled={sending}><Icon name="image" /></button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { sendPhoto(e.target.files?.[0]); e.target.value = ""; }} />
                <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe tu respuesta" />
                <button className="btn btn-primary shrink-0 px-4" disabled={sending || !text.trim()} aria-label="Enviar"><Icon name="arrow" /></button>
              </form>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="card bg-white p-4 text-sm">
                <p className="font-bold">Relacionado con este cliente</p>
                {!related.requests.length && !related.orders.length && <p className="mt-1 text-muted">Sin solicitudes ni pedidos con el mismo correo o teléfono.</p>}
                <ul className="mt-2 space-y-1">
                  {related.requests.map((r) => <li key={r.id}><Link className="underline" href={`/admin/solicitudes/${r.id}`}>Solicitud {r.code}</Link> <StatusBadge status={r.status} /></li>)}
                  {related.orders.map((o) => <li key={o.id}><Link className="underline" href={`/admin/pedidos/${o.id}`}>Pedido {o.code}</Link> <StatusBadge status={o.status} /></li>)}
                </ul>
              </div>
              <NotesPanel entity="conversation" id={conv.id} />
            </div>
          </div>
        ) : (
          <div className="hidden lg:block"><Empty text="Elige una conversación para verla." /></div>
        )}
      </div>
    </div>
  );
}
