"use client";

import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { readTokens, saveChatToken } from "./cart";
import { dateTime, friendlyError, publicImage } from "@/lib/format";
import Icon from "@/components/ui/Icon";
import type { Section } from "@/lib/types";

type Msg = { id: string; sender: "cliente" | "admin" | "bot"; body: string | null; image_path: string | null; at: string };
type Conv = { needs_human: boolean; status: string; messages: Msg[] };

export default function ChatBox({ section }: { section: Section }) {
  const sb = supabaseBrowser();
  const [token, setToken] = useState<string | null>(null);
  const [conv, setConv] = useState<Conv | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  async function refresh(t: string) {
    const { data } = await sb.rpc("get_conversation", { p_token: t });
    if (data) setConv(data as Conv);
    else {
      saveChatToken(undefined);
      setToken(null);
    }
  }

  useEffect(() => {
    const t = readTokens().chat ?? null;
    setToken(t);
    setReady(true);
    if (t) refresh(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Revisa respuestas nuevas cada 8 segundos mientras la página está visible
  useEffect(() => {
    if (!token) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refresh(token);
    }, 8000);
    return () => clearInterval(id);
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [conv?.messages.length]);

  async function start(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { data, error } = await sb.rpc("start_conversation", {
      p_name: fd.get("name"),
      p_contact: fd.get("contact"),
      p_email: fd.get("email") || null,
      p_section: section,
    });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    saveChatToken(data.token);
    setToken(data.token);
    refresh(data.token);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !text.trim()) return;
    setBusy(true);
    setError(null);
    const { data, error } = await sb.rpc("send_customer_message", { p_token: token, p_body: text });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    setText("");
    setConv(data as Conv);
  }

  if (!ready) return <div className="skeleton h-96 rounded-card" />;

  if (!token) {
    return (
      <form onSubmit={start} className="card space-y-4 p-5">
        <p className="text-lg font-bold">Escríbenos</p>
        <p className="text-sm text-muted">Déjanos tus datos para poder responderte.</p>
        <div>
          <label className="label" htmlFor="c-name">Nombre</label>
          <input id="c-name" name="name" required className="field" maxLength={120} autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="c-contact">WhatsApp</label>
          <input id="c-contact" name="contact" required className="field" inputMode="tel" placeholder="+52 …" maxLength={30} autoComplete="tel" />
        </div>
        <div>
          <label className="label" htmlFor="c-email">Correo <span className="font-normal text-muted">(opcional)</span></label>
          <input id="c-email" name="email" type="email" className="field" maxLength={160} autoComplete="email" />
        </div>
        {error && <p className="text-sm font-bold text-bad" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Abriendo…" : "Iniciar conversación"}</button>
      </form>
    );
  }

  return (
    <div className="card flex h-[70vh] min-h-[420px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="font-bold">Conversación</p>
        {conv?.needs_human && <span className="text-xs font-bold text-muted">Te atiende una persona del equipo</span>}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {conv?.messages.map((m) => (
          <div key={m.id} className={`flex ${m.sender === "cliente" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-card px-4 py-2.5 text-[15px] ${m.sender === "cliente" ? "bg-accent text-accent-fg" : "bg-surface-2"}`}>
              {m.sender !== "cliente" && (
                <p className="mb-0.5 text-[11px] font-bold uppercase tracking-wider opacity-70">{m.sender === "bot" ? "Asistente automático" : "HYPE"}</p>
              )}
              {m.image_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={publicImage("propuestas", m.image_path)!} alt="Imagen enviada" className="mb-2 max-h-64 rounded-ui" />
              )}
              {m.body && <p className="whitespace-pre-line">{m.body}</p>}
              <p className="mt-1 text-[10px] opacity-60">{dateTime(m.at)}</p>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <label htmlFor="msg" className="sr-only">Mensaje</label>
        <input id="msg" className="field" placeholder="Escribe tu mensaje" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
        <button className="btn btn-primary shrink-0 px-4" disabled={busy || !text.trim()} aria-label="Enviar">
          <Icon name="arrow" />
        </button>
      </form>
      {error && <p className="px-4 pb-3 text-sm font-bold text-bad" role="alert">{error}</p>}
      <p className="px-4 pb-3 text-[11px] text-muted">
        Escribe “hablar con una persona” en cualquier momento para que te atienda alguien del equipo.
      </p>
    </div>
  );
}
