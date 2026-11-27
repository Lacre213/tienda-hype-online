"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dateTime, friendlyError } from "@/lib/format";
import { useToast } from "./ui";

/** Notas internas: solo las ve el administrador. */
export default function NotesPanel({ entity, id }: { entity: "request" | "order" | "conversation"; id: string }) {
  const sb = supabaseBrowser();
  const toast = useToast();
  const [notes, setNotes] = useState<{ id: string; note: string; created_at: string }[]>([]);
  const [text, setText] = useState("");

  const load = useCallback(async () => {
    const { data } = await sb.from("internal_notes").select("id,note,created_at").eq("entity_type", entity).eq("entity_id", id).order("created_at", { ascending: false });
    setNotes(data ?? []);
  }, [entity, id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    if (!text.trim()) return;
    const { data: u } = await sb.auth.getUser();
    const { error } = await sb.from("internal_notes").insert({ entity_type: entity, entity_id: id, note: text.trim(), created_by: u.user?.id });
    if (error) return toast(friendlyError(error), "bad");
    setText("");
    load();
  }

  return (
    <div className="card bg-white p-4">
      <p className="font-bold">Notas internas</p>
      <p className="hint">Privadas. El cliente nunca las ve.</p>
      <div className="mt-3 flex gap-2">
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe una nota" onKeyDown={(e) => e.key === "Enter" && add()} />
        <button className="btn btn-primary shrink-0" onClick={add}>Agregar</button>
      </div>
      <ul className="mt-3 space-y-2">
        {notes.map((n) => (
          <li key={n.id} className="rounded-ui bg-surface-2 p-3 text-sm">
            <p className="whitespace-pre-line">{n.note}</p>
            <p className="mt-1 text-xs text-muted">{dateTime(n.created_at)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
