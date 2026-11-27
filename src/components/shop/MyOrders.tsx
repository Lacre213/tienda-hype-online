"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { readTokens } from "./cart";
import { STATUS_LABEL } from "@/lib/constants";
import { dateShort, friendlyError, money } from "@/lib/format";
import EmptyState from "./EmptyState";
import type { FlowStatus, Section } from "@/lib/types";

type Rec = { code: string; token: string; status: FlowStatus; section: Section; created_at: string; total?: number | null; has_proposal?: boolean };
type Records = { requests: Rec[]; orders: Rec[] };

function merge(a: Records, b: Records | null): Records {
  if (!b) return a;
  const uniq = (x: Rec[]) => [...new Map(x.map((r) => [r.token, r])).values()].sort((p, q) => q.created_at.localeCompare(p.created_at));
  return { requests: uniq([...a.requests, ...b.requests]), orders: uniq([...a.orders, ...b.orders]) };
}

export default function MyOrders({ section }: { section: Section }) {
  const sb = supabaseBrowser();
  const [data, setData] = useState<Records | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const t = readTokens();
    const [{ data: local }, { data: session }] = await Promise.all([
      sb.rpc("lookup_tokens", { p_requests: t.requests, p_orders: t.orders }),
      sb.auth.getUser(),
    ]);
    let result: Records = (local as Records) ?? { requests: [], orders: [] };
    if (session.user) {
      setEmail(session.user.email ?? null);
      const { data: mine } = await sb.rpc("my_records");
      result = merge(result, mine as Records | null);
    } else setEmail(null);
    setData(result);
  }

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await sb.auth.signInWithOtp({
      email: loginEmail.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/${section}/mis-pedidos`, shouldCreateUser: true },
    });
    setBusy(false);
    if (error) return setError(error.message.includes("rate") ? "Espera un momento antes de pedir otro correo." : friendlyError(error));
    setSent(true);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await sb.auth.verifyOtp({ email: loginEmail.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) return setError("El código no es correcto o ya venció.");
    setSent(false);
    load();
  }

  if (!data) return <div className="skeleton mt-8 h-40 rounded-card" />;
  const empty = !data.requests.length && !data.orders.length;

  return (
    <div className="mt-8 space-y-10">
      {empty ? (
        <EmptyState icon="box" title="Aún no hay pedidos en este dispositivo" text="Si ya hiciste una solicitud o un pedido, entra con tu correo para verlos." />
      ) : (
        <>
          {data.orders.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold">Pedidos</h2>
              <ul className="space-y-2">
                {data.orders.map((o) => (
                  <li key={o.token}>
                    <Link href={`/${o.section}/pedido/${o.token}`} className="card flex items-center justify-between gap-3 p-4 hover:border-accent">
                      <span>
                        <span className="block font-bold">{o.code}</span>
                        <span className="text-sm text-muted">{dateShort(o.created_at)} · {o.section.toUpperCase()}</span>
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-bold">{STATUS_LABEL[o.status]}</span>
                        <span className="text-sm text-muted">{money(o.total) ?? ""}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {data.requests.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold">Solicitudes por fotografía</h2>
              <ul className="space-y-2">
                {data.requests.map((r) => (
                  <li key={r.token}>
                    <Link href={`/${r.section}/solicitud/${r.token}`} className="card flex items-center justify-between gap-3 p-4 hover:border-accent">
                      <span>
                        <span className="block font-bold">{r.code}</span>
                        <span className="text-sm text-muted">{dateShort(r.created_at)} · {r.section.toUpperCase()}</span>
                      </span>
                      <span className="text-right text-sm">
                        <span className="block font-bold">{STATUS_LABEL[r.status]}</span>
                        {r.has_proposal && <span className="text-accent font-bold">Propuesta disponible</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <section className="card p-5">
        {email ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>Sesión iniciada como <b>{email}</b></span>
            <button type="button" className="btn btn-ghost min-h-10" onClick={async () => { await sb.auth.signOut(); load(); }}>Cerrar sesión</button>
          </div>
        ) : !sent ? (
          <form onSubmit={sendLink} className="space-y-3">
            <p className="font-bold">Ver todos mis pedidos con mi correo</p>
            <p className="text-sm text-muted">Te enviaremos un enlace de acceso al correo que usaste en tus solicitudes o pedidos. No necesitas contraseña.</p>
            <input type="email" required className="field" placeholder="tu@correo.com" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} autoComplete="email" />
            <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Enviando…" : "Enviarme el acceso"}</button>
          </form>
        ) : (
          <form onSubmit={verify} className="space-y-3">
            <p className="font-bold">Revisa tu correo</p>
            <p className="text-sm text-muted">Abre el enlace que te enviamos a <b>{loginEmail}</b>. Si el correo incluye un código, también puedes escribirlo aquí.</p>
            <input inputMode="numeric" className="field tracking-[0.4em]" placeholder="Código" value={code} onChange={(e) => setCode(e.target.value)} maxLength={10} />
            <button className="btn btn-primary w-full" disabled={busy || code.length < 6}>Entrar con código</button>
            <button type="button" className="w-full text-sm text-muted underline" onClick={() => setSent(false)}>Usar otro correo</button>
          </form>
        )}
        {error && <p className="mt-3 text-sm font-bold text-bad" role="alert">{error}</p>}
      </section>
    </div>
  );
}
