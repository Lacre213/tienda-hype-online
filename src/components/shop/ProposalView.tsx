"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Gallery from "./Gallery";
import Icon from "@/components/ui/Icon";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dateShort, friendlyError, money, publicImage } from "@/lib/format";

export type Alternative = {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  description: string | null;
  size: string | null;
  size_system: string | null;
  color: string | null;
  final_price: number | null;
  availability_confirmed: boolean;
  lead_time: string | null;
  observations: string | null;
  customer_choice: string | null;
  quote_expires_at: string | null;
  images: { path: string; thumb: string | null }[];
};

export default function ProposalView({
  token,
  alternatives,
  response,
  closed,
}: {
  token: string;
  alternatives: Alternative[];
  response: string | null;
  closed: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [askFor, setAskFor] = useState<string | null>(null);

  async function respond(action: "interesado" | "mas_info" | "ninguna", altId: string | null) {
    setBusy(`${action}:${altId}`);
    setError(null);
    const { error } = await supabaseBrowser().rpc("respond_proposal", {
      p_token: token,
      p_alternative: altId,
      p_action: action,
      p_message: msg || null,
    });
    setBusy(null);
    if (error) return setError(friendlyError(error));
    setOk(
      action === "interesado"
        ? "¡Listo! Te contactaremos para confirmar y preparar tu pedido."
        : action === "mas_info"
          ? "Recibimos tu pregunta. Te responderemos pronto."
          : "Gracias por avisarnos.",
    );
    setAskFor(null);
    setMsg("");
    router.refresh();
  }

  return (
    <div className="mt-6 space-y-8">
      {ok && <p className="card border-ok p-4 text-sm font-bold text-ok" role="status">{ok}</p>}
      {error && <p className="rounded-ui border border-bad p-3 text-sm font-bold text-bad" role="alert">{error}</p>}

      {alternatives.map((a, n) => {
        const imgs = a.images.map((i) => ({ full: publicImage("propuestas", i.path)!, thumb: publicImage("propuestas", i.thumb ?? i.path)! }));
        return (
          <article key={a.id} className={`card overflow-hidden ${a.customer_choice === "interesado" ? "border-accent" : ""}`}>
            <div className="grid gap-5 p-4 sm:grid-cols-2">
              <Gallery images={imgs} alt={a.name || `Opción ${n + 1}`} />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted">Opción {n + 1}</p>
                {a.brand && <p className="mt-2 text-sm font-bold uppercase tracking-wider text-muted">{a.brand}</p>}
                <h3 className="text-xl font-bold">{a.name || `Opción ${n + 1}`}</h3>
                {a.model && <p className="text-sm text-muted">Modelo: {a.model}</p>}
                <p className="mt-3 text-2xl font-bold">{money(a.final_price) ?? "Precio por confirmar"}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  {a.size && (<><dt className="text-muted">Talla</dt><dd className="font-bold">{a.size} {a.size_system}</dd></>)}
                  {a.color && (<><dt className="text-muted">Color</dt><dd className="font-bold">{a.color}</dd></>)}
                  <dt className="text-muted">Disponibilidad</dt>
                  <dd className={`font-bold ${a.availability_confirmed ? "text-ok" : "text-warn"}`}>
                    {a.availability_confirmed ? "Confirmada" : "Por confirmar"}
                  </dd>
                  {a.lead_time && (<><dt className="text-muted">Plazo estimado</dt><dd className="font-bold">{a.lead_time}</dd></>)}
                  {a.quote_expires_at && (<><dt className="text-muted">Válida hasta</dt><dd className="font-bold">{dateShort(a.quote_expires_at)}</dd></>)}
                </dl>
                {a.description && <p className="mt-3 whitespace-pre-line text-sm text-muted">{a.description}</p>}
                {a.observations && <p className="mt-2 whitespace-pre-line text-sm text-muted">{a.observations}</p>}

                {a.customer_choice === "interesado" && (
                  <p className="mt-4 flex items-center gap-2 text-sm font-bold text-ok"><Icon name="check" size={18} /> Marcaste esta opción</p>
                )}

                {!closed && (
                  <div className="mt-5 grid gap-2">
                    <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => respond("interesado", a.id)}>
                      {busy === `interesado:${a.id}` ? "Enviando…" : "Me interesa"}
                    </button>
                    {askFor === a.id ? (
                      <div className="space-y-2">
                        <textarea className="field" placeholder="¿Qué te gustaría saber?" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={1000} />
                        <button type="button" className="btn btn-ghost w-full" disabled={!!busy || !msg.trim()} onClick={() => respond("mas_info", a.id)}>
                          Enviar pregunta
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="btn btn-ghost" onClick={() => setAskFor(a.id)}>Quiero más información</button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}

      {!closed && response !== "ninguna" && (
        <div className="text-center">
          <button type="button" className="text-sm font-bold text-muted underline underline-offset-4" disabled={!!busy} onClick={() => {
            if (confirm("¿Confirmas que ninguna de estas opciones te interesa?")) respond("ninguna", null);
          }}>
            Ninguna opción me interesa
          </button>
        </div>
      )}
      {response === "ninguna" && <p className="text-center text-sm text-muted">Nos indicaste que ninguna opción te interesa.</p>}
    </div>
  );
}
