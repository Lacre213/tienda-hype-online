"use client";

import { useState } from "react";

export default function PayButton({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const json = await res.json();
      if (!res.ok || !json.url) throw new Error(json.error || "No se pudo iniciar el pago");
      window.location.href = json.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar el pago");
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn btn-primary w-full" onClick={pay} disabled={busy}>
        {busy ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}
      </button>
      <p className="hint mt-2 text-center">Serás dirigido a Mercado Pago para completar el pago de forma segura.</p>
      {error && <p className="mt-2 text-sm font-bold text-bad" role="alert">{error}</p>}
    </div>
  );
}
