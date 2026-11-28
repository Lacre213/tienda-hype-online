"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader, Segmented, Toggle, useLookups, useToast } from "./ui";
import Icon from "@/components/ui/Icon";
import { friendlyError, publicImage, slugify } from "@/lib/format";
import { uploadOptimized, validateImageFile } from "@/lib/images";
import { supabaseBrowser } from "@/lib/supabase/client";

type Tab = "general" | "portada" | "categorias" | "tallas" | "colores" | "bot" | "paginas";

export default function SettingsView({ initialTab }: { initialTab?: string }) {
  const [tab, setTab] = useState<Tab>((["general", "portada", "categorias", "tallas", "colores", "bot", "paginas"].includes(initialTab ?? "") ? initialTab : "general") as Tab);
  return (
    <div>
      <PageHeader title="Configuración" />
      <div className="no-scrollbar mb-5 overflow-x-auto">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "general", label: "Tienda" },
            { value: "portada", label: "Inicio" },
            { value: "categorias", label: "Categorías" },
            { value: "tallas", label: "Tallas" },
            { value: "colores", label: "Colores" },
            { value: "bot", label: "Bot y preguntas" },
            { value: "paginas", label: "Políticas" },
          ]}
        />
      </div>
      {tab === "general" && <GeneralTab />}
      {tab === "portada" && <HomeTab />}
      {tab === "categorias" && <CategoriesTab />}
      {tab === "tallas" && <SizesTab />}
      {tab === "colores" && <ColorsTab />}
      {tab === "bot" && <BotTab />}
      {tab === "paginas" && <PagesTab />}
    </div>
  );
}

/* ---------- Ajustes clave/valor ---------- */
function useSettings(keys: string[]) {
  const sb = supabaseBrowser();
  const [values, setValues] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    sb.from("settings").select("key,value").in("key", keys).then(({ data }) => {
      const v: Record<string, unknown> = {};
      (data ?? []).forEach((r: { key: string; value: unknown }) => (v[r.key] = r.value));
      setValues(v);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function save(v: Record<string, unknown>) {
    const rows = Object.entries(v).map(([key, value]) => ({ key, value, is_public: true, updated_at: new Date().toISOString() }));
    return sb.from("settings").upsert(rows);
  }
  return { values, setValues, save };
}

function GeneralTab() {
  const toast = useToast();
  const keys = ["store_name", "whatsapp_number", "contact_email", "business_hours", "purchase_conditions", "shipping_mode", "shipping_flat_amount", "payments_enabled", "section_men_tagline", "section_women_tagline"];
  const { values, setValues, save } = useSettings(keys);
  if (!values) return <div className="skeleton h-64 rounded-card" />;
  const v = (k: string) => (typeof values[k] === "string" ? (values[k] as string) : "");
  const set = (k: string, val: unknown) => setValues({ ...values, [k]: val });

  async function onSave() {
    const { error } = await save(values!);
    if (error) return toast(friendlyError(error), "bad");
    toast("Configuración guardada");
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card space-y-4 bg-white p-5">
        <p className="font-bold">Contacto</p>
        <div><label className="label">WhatsApp de la tienda (con código de país)</label><input className="field" value={v("whatsapp_number")} onChange={(e) => set("whatsapp_number", e.target.value)} placeholder="+52 55 1234 5678" /></div>
        <div><label className="label">Correo de contacto</label><input className="field" type="email" value={v("contact_email")} onChange={(e) => set("contact_email", e.target.value)} /></div>
        <div><label className="label">Horario de atención</label><input className="field" value={v("business_hours")} onChange={(e) => set("business_hours", e.target.value)} placeholder="Lunes a viernes de 10:00 a 19:00" /></div>
        <div><label className="label">Frase de la sección MEN</label><input className="field" value={v("section_men_tagline")} onChange={(e) => set("section_men_tagline", e.target.value)} /></div>
        <div><label className="label">Frase de la sección WOMEN</label><input className="field" value={v("section_women_tagline")} onChange={(e) => set("section_women_tagline", e.target.value)} /></div>
      </section>
      <section className="card space-y-4 bg-white p-5">
        <p className="font-bold">Compra y envío</p>
        <div>
          <span className="label">Costo de envío en el carrito</span>
          <Segmented value={v("shipping_mode") || "por_confirmar"} onChange={(x) => set("shipping_mode", x)} options={[{ value: "por_confirmar", label: "Lo calculo yo en cada pedido" }, { value: "fijo", label: "Monto fijo" }, { value: "incluido", label: "Incluido" }]} />
        </div>
        {v("shipping_mode") === "fijo" && (
          <div><label className="label">Monto fijo de envío (MXN)</label><input className="field" inputMode="decimal" value={v("shipping_flat_amount")} onChange={(e) => set("shipping_flat_amount", e.target.value.replace(/[^0-9.]/g, ""))} /></div>
        )}
        <div><label className="label">Condiciones de compra (se muestran en cada producto)</label><textarea className="field" value={v("purchase_conditions")} onChange={(e) => set("purchase_conditions", e.target.value)} /></div>
        <div className="rounded-ui border border-line p-3">
          <Toggle checked={values.payments_enabled === true} onChange={(x) => set("payments_enabled", x)} label="Pagos en línea con Mercado Pago" />
          <p className="hint mt-2">
            Solo funciona cuando las credenciales de Mercado Pago están configuradas en Vercel. Mientras esté apagado, los clientes verán “Te contactaremos para el pago”.
          </p>
        </div>
      </section>
      <div className="lg:col-span-2"><button className="btn btn-primary" onClick={onSave}>Guardar configuración</button></div>
    </div>
  );
}

function HomeTab() {
  const toast = useToast();
  const { values, setValues, save } = useSettings(["home_how_it_works"]);
  if (!values) return <div className="skeleton h-64 rounded-card" />;
  const text = typeof values.home_how_it_works === "string" ? (values.home_how_it_works as string) : "";

  async function onSave() {
    const { error } = await save({ home_how_it_works: text });
    if (error) return toast(friendlyError(error), "bad");
    toast("Texto guardado");
  }

  return (
    <div className="max-w-2xl space-y-4">
      <section className="card space-y-3 bg-white p-5">
        <p className="font-bold">¿Cómo funciona el bajo pedido?</p>
        <p className="hint">Este texto aparece en el inicio de MEN y WOMEN, junto al cuadro para subir la foto. Puedes usar saltos de línea.</p>
        <textarea className="field min-h-48" value={text} onChange={(e) => setValues({ ...values, home_how_it_works: e.target.value })} placeholder="Explica a tus clientes cómo funciona: tiempos, anticipo, envío…" />
        <button className="btn btn-primary" onClick={onSave}>Guardar texto</button>
      </section>
    </div>
  );
}

/* ---------- Categorías ---------- */
function CategoriesTab() {
  const sb = supabaseBrowser();
  const toast = useToast();
  const { data: lk, reload } = useLookups();
  const [name, setName] = useState("");
  if (!lk) return <div className="skeleton h-64 rounded-card" />;

  async function add() {
    if (!name.trim()) return;
    const { error } = await sb.from("categories").insert({ name: name.trim(), slug: slugify(name), sort: lk!.categories.length + 1 });
    if (error) return toast(error.message.includes("duplicate") ? "Ya existe una categoría con ese nombre" : friendlyError(error), "bad");
    setName("");
    reload();
    toast("Categoría creada");
  }
  async function update(id: string, patch: Record<string, unknown>) {
    const { error } = await sb.from("categories").update(patch).eq("id", id);
    if (error) return toast(friendlyError(error), "bad");
    reload();
  }
  async function move(i: number, d: -1 | 1) {
    const list = [...lk!.categories];
    const [x] = list.splice(i, 1);
    list.splice(i + d, 0, x);
    await sb.rpc("admin_reorder", { p_table: "categories", p_ids: list.map((c) => c.id) });
    reload();
  }
  async function remove(id: string) {
    if (!confirm("¿Eliminar esta categoría? Los productos que la usan quedarán sin categoría. Si solo quieres ocultarla, desactívala.")) return;
    await sb.from("categories").delete().eq("id", id);
    reload();
  }

  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm text-muted">Las categorías activas aparecen en el menú de MEN y WOMEN.</p>
      {lk.categories.map((c, i) => (
        <div key={c.id} className="card flex flex-wrap items-center gap-2 bg-white p-3">
          <input className="field min-h-10 flex-1 py-1" defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && update(c.id, { name: e.target.value.trim() })} aria-label="Nombre" />
          <select className="field min-h-10 w-44 py-1 text-sm" value={c.default_size_system_id ?? ""} onChange={(e) => update(c.id, { default_size_system_id: e.target.value || null })} aria-label="Tallas por defecto">
            <option value="">Sin tallas</option>
            {lk.systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <Toggle checked={c.active} onChange={(v) => update(c.id, { active: v })} label="Activa" />
          <button className="flex h-9 w-9 items-center justify-center disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir"><Icon name="back" size={16} className="rotate-90" /></button>
          <button className="flex h-9 w-9 items-center justify-center disabled:opacity-30" disabled={i === lk.categories.length - 1} onClick={() => move(i, 1)} aria-label="Bajar"><Icon name="back" size={16} className="-rotate-90" /></button>
          <button className="flex h-9 w-9 items-center justify-center text-bad" onClick={() => remove(c.id)} aria-label="Eliminar"><Icon name="trash" size={16} /></button>
          <div className="flex w-full flex-wrap gap-3 border-t border-line pt-3">
            <p className="hint w-full">Foto que aparece al pasar el cursor sobre la categoría (sin personas):</p>
            <HoverPhoto label="MEN" path={c.hover_image_men ?? null} onChange={(p) => update(c.id, { hover_image_men: p })} />
            <HoverPhoto label="WOMEN" path={c.hover_image_women ?? null} onChange={(p) => update(c.id, { hover_image_women: p })} />
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <input className="field" placeholder="Nueva categoría (ej. Bolsos)" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <button className="btn btn-primary shrink-0" onClick={add}>Agregar</button>
      </div>
    </div>
  );
}

/** Subir, cambiar o quitar la foto de una categoría (una por sección). */
function HoverPhoto({ label, path, onChange }: { label: string; path: string | null; onChange: (p: string | null) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const src = publicImage("catalogo", path ?? "");
  async function pick(f: File | undefined) {
    if (!f) return;
    const err = validateImageFile(f);
    if (err) return toast(err, "bad");
    setBusy(true);
    try {
      const up = await uploadOptimized("catalogo", "categorias", f);
      onChange(up.path);
      toast(`Foto de ${label} guardada`);
    } catch (e) {
      toast(friendlyError(e), "bad");
    }
    setBusy(false);
  }
  return (
    <div className="flex items-center gap-2">
      <div className="h-14 w-20 overflow-hidden rounded-ui bg-surface-2">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <label className="btn btn-ghost min-h-9 cursor-pointer px-3 text-xs">
        {busy ? "Subiendo…" : src ? `Cambiar ${label}` : `Foto ${label}`}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {src && <button className="text-xs font-bold text-bad underline" onClick={() => onChange(null)}>Quitar</button>}
    </div>
  );
}

/* ---------- Tallas ---------- */
function SizesTab() {
  const sb = supabaseBrowser();
  const toast = useToast();
  const { data: lk, reload } = useLookups();
  const [systemId, setSystemId] = useState<string>("");
  const [label, setLabel] = useState("");
  const [eq, setEq] = useState<{ id: string; mx: string | null; us: string | null; uk: string | null; eu: string | null; cm: string | null; section: string | null }[]>([]);
  const [newSystem, setNewSystem] = useState("");

  const loadEq = useCallback(async () => {
    const { data } = await sb.from("size_equivalences").select("*").order("sort");
    setEq(data ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    loadEq();
  }, [loadEq]);
  useEffect(() => {
    if (lk && !systemId) setSystemId(lk.systems[0]?.id ?? "");
  }, [lk, systemId]);
  if (!lk) return <div className="skeleton h-64 rounded-card" />;

  const sizes = lk.sizes.filter((s) => s.system_id === systemId);
  async function addSize() {
    if (!label.trim() || !systemId) return;
    const { error } = await sb.from("sizes").insert({ system_id: systemId, label: label.trim(), sort: (sizes.at(-1)?.sort ?? 0) + 1 });
    if (error) return toast(error.message.includes("duplicate") ? "Esa talla ya existe" : friendlyError(error), "bad");
    setLabel("");
    reload();
  }
  async function addSystem() {
    if (!newSystem.trim()) return;
    const code = slugify(newSystem).toUpperCase().replace(/-/g, "_").slice(0, 12);
    const { error } = await sb.from("size_systems").insert({ code, name: newSystem.trim(), kind: "otro", sort: lk!.systems.length + 1 });
    if (error) return toast(friendlyError(error), "bad");
    setNewSystem("");
    reload();
  }
  async function addEqRow() {
    await sb.from("size_equivalences").insert({ sort: eq.length + 1 });
    loadEq();
  }
  async function updEq(id: string, k: string, v: string) {
    await sb.from("size_equivalences").update({ [k]: v || null }).eq("id", id);
  }

  return (
    <div className="space-y-6">
      <section className="card bg-white p-5">
        <p className="mb-3 font-bold">Tallas por sistema</p>
        <select className="field mb-3 max-w-xs" value={systemId} onChange={(e) => setSystemId(e.target.value)} aria-label="Sistema de tallas">
          {lk.systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <span key={s.id} className="chip min-h-10 gap-2 text-sm">
              {s.label}
              <button onClick={async () => { await sb.from("sizes").delete().eq("id", s.id); reload(); }} aria-label={`Quitar ${s.label}`} className="text-muted hover:text-bad"><Icon name="close" size={14} /></button>
            </span>
          ))}
        </div>
        <div className="mt-3 flex max-w-md gap-2">
          <input className="field" placeholder="Nueva talla" value={label} onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSize()} />
          <button className="btn btn-primary shrink-0" onClick={addSize}>Agregar</button>
        </div>
        <div className="mt-5 flex max-w-md gap-2">
          <input className="field" placeholder="Nuevo sistema de tallas (ej. Anillos)" value={newSystem} onChange={(e) => setNewSystem(e.target.value)} />
          <button className="btn btn-ghost shrink-0" onClick={addSystem}>Crear sistema</button>
        </div>
      </section>

      <section className="card bg-white p-5">
        <p className="font-bold">Tabla de equivalencias de calzado</p>
        <p className="hint mb-3">Las equivalencias varían por marca. Escribe solo las que hayas verificado; se guardan al salir de cada casilla.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="p-1">MX</th><th className="p-1">US</th><th className="p-1">UK</th><th className="p-1">EU</th><th className="p-1">CM</th><th /></tr></thead>
            <tbody>
              {eq.map((r) => (
                <tr key={r.id}>
                  {(["mx", "us", "uk", "eu", "cm"] as const).map((k) => (
                    <td key={k} className="p-1"><input className="field min-h-9 py-1 text-sm" defaultValue={r[k] ?? ""} onBlur={(e) => updEq(r.id, k, e.target.value)} aria-label={k.toUpperCase()} /></td>
                  ))}
                  <td className="p-1"><button onClick={async () => { await sb.from("size_equivalences").delete().eq("id", r.id); loadEq(); }} className="text-bad" aria-label="Quitar fila"><Icon name="trash" size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn btn-ghost mt-3 min-h-10 text-sm" onClick={addEqRow}><Icon name="plus" size={16} /> Agregar fila</button>
      </section>
    </div>
  );
}

/* ---------- Colores ---------- */
function ColorsTab() {
  const sb = supabaseBrowser();
  const toast = useToast();
  const { data: lk, reload } = useLookups();
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#000000");
  if (!lk) return <div className="skeleton h-64 rounded-card" />;
  async function add() {
    if (!name.trim()) return;
    const { error } = await sb.from("colors").insert({ name: name.trim(), hex, sort: lk!.colors.length + 1 });
    if (error) return toast(error.message.includes("duplicate") ? "Ese color ya existe" : friendlyError(error), "bad");
    setName("");
    reload();
  }
  return (
    <div className="max-w-2xl space-y-3">
      <div className="flex flex-wrap gap-2">
        {lk.colors.map((c) => (
          <span key={c.id} className="chip min-h-10 gap-2 text-sm">
            <span className="h-4 w-4 rounded-full border border-line" style={{ background: c.hex ?? "conic-gradient(red,yellow,lime,aqua,blue,magenta,red)" }} />
            {c.name}
            <button onClick={async () => { await sb.from("colors").delete().eq("id", c.id); reload(); }} aria-label={`Quitar ${c.name}`} className="text-muted hover:text-bad"><Icon name="close" size={14} /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input type="color" className="h-12 w-14 shrink-0 rounded-ui border border-line" value={hex} onChange={(e) => setHex(e.target.value)} aria-label="Tono" />
        <input className="field" placeholder="Nombre del color" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <button className="btn btn-primary shrink-0" onClick={add}>Agregar</button>
      </div>
    </div>
  );
}

/* ---------- Bot ---------- */
type Faq = { id: string; question: string; keywords: string[]; answer: string; active: boolean; sort: number };
function BotTab() {
  const sb = supabaseBrowser();
  const toast = useToast();
  const { values, setValues, save } = useSettings(["bot_enabled", "chat_welcome", "bot_handoff_message"]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const load = useCallback(async () => {
    const { data } = await sb.from("faq_entries").select("*").order("sort");
    setFaqs(data ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    load();
  }, [load]);
  if (!values) return <div className="skeleton h-64 rounded-card" />;
  const v = (k: string) => (typeof values[k] === "string" ? (values[k] as string) : "");

  async function saveBot(patch: Record<string, unknown>) {
    const next = { ...values, ...patch };
    setValues(next);
    const { error } = await save(patch);
    if (error) toast(friendlyError(error), "bad");
    else toast("Guardado");
  }
  async function addFaq() {
    await sb.from("faq_entries").insert({ question: "Nueva pregunta", answer: "Escribe aquí la respuesta real", keywords: [], active: false, sort: faqs.length + 1 });
    load();
  }
  async function updFaq(id: string, patch: Partial<Faq>) {
    const { error } = await sb.from("faq_entries").update(patch).eq("id", id);
    if (error) return toast(friendlyError(error), "bad");
    load();
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4 bg-white p-5">
        <Toggle checked={values.bot_enabled === true} onChange={(x) => saveBot({ bot_enabled: x })} label="Bot de preguntas frecuentes activado" />
        <p className="hint">
          El bot solo responde con las respuestas que escribas abajo, cuando el mensaje del cliente contiene alguna de las palabras clave. Si no encuentra respuesta, o el cliente pide hablar con una persona, la conversación pasa a “Pendientes” para que tú respondas. La atención humana siempre tiene prioridad.
        </p>
        <div><label className="label">Mensaje de bienvenida</label><input className="field" defaultValue={v("chat_welcome")} onBlur={(e) => saveBot({ chat_welcome: e.target.value })} /></div>
        <div><label className="label">Mensaje cuando pasa a atención humana</label><input className="field" defaultValue={v("bot_handoff_message")} onBlur={(e) => saveBot({ bot_handoff_message: e.target.value })} /></div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-bold">Preguntas frecuentes</p>
          <button className="btn btn-primary min-h-10 text-sm" onClick={addFaq}><Icon name="plus" size={16} /> Agregar</button>
        </div>
        <p className="hint">También se muestran en la página de Atención al cliente cuando están activas. Escribe solo información real y vigente.</p>
        {faqs.map((f) => (
          <div key={f.id} className="card space-y-3 bg-white p-4">
            <input className="field font-bold" defaultValue={f.question} onBlur={(e) => e.target.value !== f.question && updFaq(f.id, { question: e.target.value })} aria-label="Pregunta" />
            <textarea className="field" defaultValue={f.answer} onBlur={(e) => e.target.value !== f.answer && updFaq(f.id, { answer: e.target.value })} aria-label="Respuesta" />
            <div>
              <label className="label">Palabras clave (separadas por coma)</label>
              <input className="field" defaultValue={f.keywords.join(", ")} onBlur={(e) => updFaq(f.id, { keywords: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="pago, pagar, tarjeta" />
            </div>
            <div className="flex items-center justify-between">
              <Toggle checked={f.active} onChange={(x) => updFaq(f.id, { active: x })} label="Activa" />
              <button className="text-sm font-bold text-bad" onClick={async () => { if (confirm("¿Eliminar esta pregunta?")) { await sb.from("faq_entries").delete().eq("id", f.id); load(); } }}>Eliminar</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ---------- Páginas de políticas ---------- */
type Page = { slug: string; title: string; content: string; published: boolean; updated_at: string };
function PagesTab() {
  const sb = supabaseBrowser();
  const toast = useToast();
  const [pages, setPages] = useState<Page[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data } = await sb.from("info_pages").select("*").order("sort");
    setPages(data ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    load();
  }, [load]);

  async function save(p: Page, content: string, title: string, published: boolean) {
    if (published && !content.trim()) return toast("Escribe el contenido antes de publicar", "bad");
    const { error } = await sb.from("info_pages").update({ content, title, published }).eq("slug", p.slug);
    if (error) return toast(friendlyError(error), "bad");
    toast(published ? "Página publicada" : "Guardado (no publicado)");
    load();
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Escribe tus políticas reales. Nada se publica hasta que tú lo decidas. Te recomendamos revisar los textos legales con un profesional.</p>
      {pages.map((p) => (
        <PageEditor key={p.slug} page={p} open={open === p.slug} onToggle={() => setOpen(open === p.slug ? null : p.slug)} onSave={save} />
      ))}
    </div>
  );
}

function PageEditor({ page, open, onToggle, onSave }: { page: Page; open: boolean; onToggle: () => void; onSave: (p: Page, c: string, t: string, pub: boolean) => void }) {
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);
  return (
    <div className="card bg-white">
      <button className="flex w-full items-center justify-between p-4 text-left" onClick={onToggle} aria-expanded={open}>
        <span className="font-bold">{page.title}</span>
        <span className={`text-xs font-bold ${page.published ? "text-[#1f7a3d]" : "text-muted"}`}>{page.published ? "Publicada" : "Sin publicar"}</span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-line p-4">
          <input className="field font-bold" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Título" />
          <textarea className="field min-h-64" value={content} onChange={(e) => setContent(e.target.value)} aria-label="Contenido" />
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => onSave(page, content, title, true)}>Guardar y publicar</button>
            <button className="btn btn-ghost" onClick={() => onSave(page, content, title, false)}>Guardar sin publicar</button>
          </div>
        </div>
      )}
    </div>
  );
}
