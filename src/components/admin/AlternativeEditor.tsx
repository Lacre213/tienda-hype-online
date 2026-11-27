"use client";

import { useState } from "react";
import ImageManager, { persistImages, type EditableImage } from "./ImageManager";
import { Toggle, useToast, type Lookups } from "./ui";
import Icon from "@/components/ui/Icon";
import { friendlyError, money } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";

export type AltRow = {
  id: string;
  request_id: string;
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
  visible: boolean;
  sort: number;
  customer_choice: string | null;
  supplier_name: string | null;
  supplier_ref: string | null;
  supplier_price: number | null;
  intl_shipping: number | null;
  other_costs: number | null;
  desired_margin_pct: number | null;
  quote_expires_at: string | null;
  total_cost: number | null;
  profit: number | null;
  alternative_images?: { id: string; path: string; thumb_path: string | null; sort: number }[];
};

const num = (s: string) => {
  const v = s.trim() === "" ? null : Number(s.replace(/[^0-9.]/g, ""));
  return v !== null && Number.isFinite(v) ? v : null;
};
const str = (n: number | null) => (n === null || n === undefined ? "" : String(n));

export function costSummary(a: { supplier_price: number | null; intl_shipping: number | null; other_costs: number | null; final_price: number | null }) {
  const cost = (a.supplier_price ?? 0) + (a.intl_shipping ?? 0) + (a.other_costs ?? 0);
  const profit = a.final_price !== null ? a.final_price - cost : null;
  const margin = a.final_price ? (profit! / a.final_price) * 100 : null;
  return { cost, profit, margin };
}

export default function AlternativeEditor({
  alt, index, lk, onSaved, onDelete, onMove, isFirst, isLast,
}: {
  alt: AltRow; index: number; lk: Lookups;
  onSaved: () => void; onDelete: () => void; onMove: (dir: -1 | 1) => void; isFirst: boolean; isLast: boolean;
}) {
  const sb = supabaseBrowser();
  const toast = useToast();
  const [open, setOpen] = useState(!alt.name);
  const [f, setF] = useState({
    name: alt.name, brand: alt.brand ?? "", model: alt.model ?? "", description: alt.description ?? "",
    size: alt.size ?? "", size_system: alt.size_system ?? "", color: alt.color ?? "",
    final_price: str(alt.final_price), availability_confirmed: alt.availability_confirmed, lead_time: alt.lead_time ?? "",
    observations: alt.observations ?? "", visible: alt.visible, supplier_name: alt.supplier_name ?? "",
    supplier_ref: alt.supplier_ref ?? "", supplier_price: str(alt.supplier_price), intl_shipping: str(alt.intl_shipping),
    other_costs: str(alt.other_costs), desired_margin_pct: str(alt.desired_margin_pct), quote_expires_at: alt.quote_expires_at ?? "",
  });
  const initialImgs = (alt.alternative_images ?? []).sort((a, b) => a.sort - b.sort).map((i) => ({ ...i, key: i.id }));
  const [images, setImages] = useState<EditableImage[]>(initialImgs);
  const [original, setOriginal] = useState<EditableImage[]>(initialImgs);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  const c = costSummary({ supplier_price: num(f.supplier_price), intl_shipping: num(f.intl_shipping), other_costs: num(f.other_costs), final_price: num(f.final_price) });
  const m = num(f.desired_margin_pct);
  const suggested = m !== null && m < 100 && c.cost > 0 ? Math.ceil(c.cost / (1 - m / 100)) : null;
  const system = lk.systems.find((s) => s.code === f.size_system);
  const sizes = lk.sizes.filter((s) => s.system_id === system?.id);

  async function save() {
    if (images.some((i) => i.uploading)) return toast("Espera a que terminen de subir las fotos", "bad");
    setSaving(true);
    const { error } = await sb.from("alternatives").update({
      name: f.name.trim(), brand: f.brand.trim() || null, model: f.model.trim() || null, description: f.description.trim() || null,
      size: f.size.trim() || null, size_system: f.size_system || null, color: f.color.trim() || null,
      final_price: num(f.final_price), availability_confirmed: f.availability_confirmed, lead_time: f.lead_time.trim() || null,
      observations: f.observations.trim() || null, visible: f.visible, supplier_name: f.supplier_name.trim() || null,
      supplier_ref: f.supplier_ref.trim() || null, supplier_price: num(f.supplier_price), intl_shipping: num(f.intl_shipping),
      other_costs: num(f.other_costs), desired_margin_pct: num(f.desired_margin_pct), quote_expires_at: f.quote_expires_at || null,
    }).eq("id", alt.id);
    if (!error) {
      try {
        await persistImages({ table: "alternative_images", fk: "alternative_id", ownerId: alt.id, bucket: "propuestas", images, original });
        const { data } = await sb.from("alternative_images").select("*").eq("alternative_id", alt.id).order("sort");
        const imgs = (data ?? []).map((i) => ({ ...i, key: i.id }));
        setImages(imgs);
        setOriginal(imgs);
      } catch (e) {
        setSaving(false);
        return toast(friendlyError(e), "bad");
      }
    }
    setSaving(false);
    if (error) return toast(friendlyError(error), "bad");
    toast("Alternativa guardada");
    onSaved();
  }

  return (
    <article className={`card bg-white ${alt.customer_choice === "interesado" ? "border-2 border-[#1f7a3d]" : ""}`}>
      <div className="flex items-center gap-2 p-3">
        <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-black">{index + 1}</span>
          <span className="min-w-0">
            <span className="block truncate font-bold">{f.name || "Nueva alternativa"}</span>
            <span className="text-xs text-muted">
              {money(num(f.final_price)) ?? "Sin precio"} · {f.visible ? "Visible para el cliente" : "Oculta"}
              {alt.customer_choice === "interesado" && " · ⭐ Le interesa al cliente"}
              {alt.customer_choice === "mas_info" && " · Pidió más información"}
            </span>
          </span>
        </button>
        <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30" disabled={isFirst} onClick={() => onMove(-1)} aria-label="Subir"><Icon name="back" size={16} className="rotate-90" /></button>
        <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30" disabled={isLast} onClick={() => onMove(1)} aria-label="Bajar"><Icon name="back" size={16} className="-rotate-90" /></button>
      </div>

      {open && (
        <div className="space-y-5 border-t border-line p-4">
          <ImageManager bucket="propuestas" folder={`alternativas/${alt.id}`} images={images} onChange={setImages} max={10} />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Nombre</label>
              <input className="field" value={f.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div><label className="label">Marca</label><input className="field" value={f.brand} onChange={(e) => set("brand", e.target.value)} /></div>
            <div><label className="label">Modelo</label><input className="field" value={f.model} onChange={(e) => set("model", e.target.value)} /></div>
            <div>
              <label className="label">Sistema de tallas</label>
              <select className="field" value={f.size_system} onChange={(e) => set("size_system", e.target.value)}>
                <option value="">—</option>
                {lk.systems.map((s) => <option key={s.id} value={s.code}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Talla confirmada</label>
              <input className="field" list={`sizes-${alt.id}`} value={f.size} onChange={(e) => set("size", e.target.value)} />
              <datalist id={`sizes-${alt.id}`}>{sizes.map((s) => <option key={s.id} value={s.label} />)}</datalist>
            </div>
            <div>
              <label className="label">Color</label>
              <input className="field" list={`colors-${alt.id}`} value={f.color} onChange={(e) => set("color", e.target.value)} />
              <datalist id={`colors-${alt.id}`}>{lk.colors.map((c) => <option key={c.id} value={c.name} />)}</datalist>
            </div>
            <div><label className="label">Tiempo estimado</label><input className="field" value={f.lead_time} onChange={(e) => set("lead_time", e.target.value)} placeholder="Ej. 20 días" /></div>
            <div className="sm:col-span-2"><label className="label">Descripción</label><textarea className="field min-h-20" value={f.description} onChange={(e) => set("description", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label">Observaciones para el cliente</label><textarea className="field min-h-20" value={f.observations} onChange={(e) => set("observations", e.target.value)} /></div>
          </div>
          <Toggle checked={f.availability_confirmed} onChange={(v) => set("availability_confirmed", v)} label="Disponibilidad confirmada con el proveedor" />

          <div className="rounded-ui border-2 border-dashed border-line p-4">
            <p className="flex items-center gap-2 text-sm font-black"><Icon name="eyeOff" size={16} /> Costos privados (el cliente nunca los ve)</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div><label className="label">Proveedor</label><input className="field" value={f.supplier_name} onChange={(e) => set("supplier_name", e.target.value)} /></div>
              <div><label className="label">Referencia / enlace del proveedor</label><input className="field" value={f.supplier_ref} onChange={(e) => set("supplier_ref", e.target.value)} /></div>
              <div><label className="label">Precio del proveedor (MXN)</label><input className="field" inputMode="decimal" value={f.supplier_price} onChange={(e) => set("supplier_price", e.target.value)} /></div>
              <div><label className="label">Envío internacional (MXN)</label><input className="field" inputMode="decimal" value={f.intl_shipping} onChange={(e) => set("intl_shipping", e.target.value)} /></div>
              <div><label className="label">Otros costos (MXN)</label><input className="field" inputMode="decimal" value={f.other_costs} onChange={(e) => set("other_costs", e.target.value)} /></div>
              <div><label className="label">Margen deseado (%)</label><input className="field" inputMode="decimal" value={f.desired_margin_pct} onChange={(e) => set("desired_margin_pct", e.target.value)} /></div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-ui bg-surface-2 p-2"><p className="text-xs text-muted">Costo total</p><p className="font-black">{money(c.cost)}</p></div>
              <div className="rounded-ui bg-surface-2 p-2"><p className="text-xs text-muted">Ganancia</p><p className={`font-black ${c.profit !== null && c.profit < 0 ? "text-bad" : ""}`}>{c.profit !== null ? money(c.profit) : "—"}</p></div>
              <div className="rounded-ui bg-surface-2 p-2"><p className="text-xs text-muted">Margen</p><p className="font-black">{c.margin !== null ? `${c.margin.toFixed(1)}%` : "—"}</p></div>
            </div>
            {suggested !== null && (
              <p className="mt-3 text-sm">
                Precio sugerido para {m}% de margen: <b>{money(suggested)}</b>{" "}
                <button type="button" className="font-bold underline" onClick={() => set("final_price", String(suggested))}>Usar</button>
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Precio final para el cliente (MXN)</label>
              <input className="field text-lg font-bold" inputMode="decimal" value={f.final_price} onChange={(e) => set("final_price", e.target.value)} />
            </div>
            <div>
              <label className="label">Cotización válida hasta</label>
              <input type="date" className="field" value={f.quote_expires_at} onChange={(e) => set("quote_expires_at", e.target.value)} />
            </div>
          </div>

          <Toggle checked={f.visible} onChange={(v) => set("visible", v)} label="Mostrar esta alternativa al cliente" />

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={saving} onClick={save}>{saving ? "Guardando…" : "Guardar alternativa"}</button>
            <button type="button" className="btn btn-ghost text-bad" onClick={onDelete}><Icon name="trash" size={16} /> Eliminar</button>
          </div>
        </div>
      )}
    </article>
  );
}
