"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function AdminLogin() {
  const sb = supabaseBrowser();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [denied, setDenied] = useState<string | null>(null);

  async function afterLogin() {
    const { data: ok } = await sb.rpc("claim_first_admin");
    if (ok) {
      router.replace("/admin");
      router.refresh();
    } else {
      const { data } = await sb.auth.getUser();
      setDenied(data.user?.email ?? "");
    }
  }

  useEffect(() => {
    sb.auth.getUser().then(({ data }) => {
      if (data.user) afterLogin();
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/admin/entrar` },
    });
    setBusy(false);
    if (error) return setMsg(error.message.toLowerCase().includes("rate") ? "Espera un minuto antes de pedir otro correo." : "No pudimos enviar el correo. Revisa la dirección.");
    setSent(true);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) return setMsg("El código no es correcto o ya venció.");
    afterLogin();
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f5f5f5] px-4">
      <div className="card w-full max-w-sm p-6">
        <p className="text-2xl font-black tracking-tight">HYPE · Administración</p>
        {denied !== null ? (
          <div className="mt-4 space-y-4 text-sm">
            <p>La cuenta <b>{denied}</b> no tiene permisos de administrador.</p>
            <button className="btn btn-ghost w-full" onClick={async () => { await sb.auth.signOut(); setDenied(null); setSent(false); }}>
              Usar otra cuenta
            </button>
          </div>
        ) : !sent ? (
          <form onSubmit={send} className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="email">Tu correo</label>
              <input id="email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Enviando…" : "Enviarme el acceso"}</button>
            <p className="hint">Te enviaremos un enlace de acceso. No necesitas contraseña.</p>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-5 space-y-4">
            <p className="text-sm">Abre el enlace que enviamos a <b>{email}</b> desde este mismo dispositivo. Si recibiste un código, escríbelo aquí:</p>
            <input inputMode="numeric" className="field tracking-[0.4em]" placeholder="Código" value={code} onChange={(e) => setCode(e.target.value)} maxLength={10} />
            <button className="btn btn-primary w-full" disabled={busy || code.length < 6}>Entrar</button>
            <button type="button" className="w-full text-sm text-muted underline" onClick={() => setSent(false)}>Cambiar correo</button>
          </form>
        )}
        {msg && <p className="mt-3 text-sm font-bold text-bad" role="alert">{msg}</p>}
      </div>
    </main>
  );
}
