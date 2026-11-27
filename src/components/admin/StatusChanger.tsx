"use client";

import { useState } from "react";
import { STATUS_LABEL } from "@/lib/constants";
import { friendlyError } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { FlowStatus } from "@/lib/types";
import { StatusBadge, useToast } from "./ui";

export default function StatusChanger({
  entity, id, current, options, onChanged,
}: {
  entity: "request" | "order"; id: string; current: FlowStatus; options: FlowStatus[]; onChanged: () => void;
}) {
  const toast = useToast();
  const [status, setStatus] = useState<FlowStatus>(current);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (status === current && !note.trim()) return;
    if (status === "pagado" && !confirm("Marca como pagado SOLO si verificaste el pago (por ejemplo, una transferencia recibida en tu cuenta). ¿Confirmas?")) return;
    if (status === "pagado" && !note.trim()) return toast("Escribe en la nota cómo verificaste el pago", "bad");
    if (status === "cancelado" && !confirm("¿Cancelar? El cliente verá este estado.")) return;
    setBusy(true);
    const { error } = await supabaseBrowser().rpc("admin_set_status", { p_entity: entity, p_id: id, p_status: status, p_note_public: note || null });
    setBusy(false);
    if (error) return toast(friendlyError(error), "bad");
    toast("Estado actualizado");
    setNote("");
    onChanged();
  }

  return (
    <div className="card space-y-3 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold">Estado</p>
        <StatusBadge status={current} />
      </div>
      <select className="field" value={status} onChange={(e) => setStatus(e.target.value as FlowStatus)} aria-label="Nuevo estado">
        {options.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
      </select>
      <textarea className="field min-h-20" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Mensaje para el cliente (opcional; lo verá en su seguimiento)" />
      <button className="btn btn-primary w-full" disabled={busy} onClick={save}>{busy ? "Guardando…" : "Actualizar estado"}</button>
    </div>
  );
}
