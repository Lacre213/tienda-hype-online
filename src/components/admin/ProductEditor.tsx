"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import ImageManager, { persistImages, removeUnreferenced, type EditableImage } from "./ImageManager";
import { PageHeader, Segmented, Toggle, useLookups, useToast } from "./ui";
import Icon from "@/components/ui/Icon";
import { AVAILABILITY_LABEL, PUBLISH_LABEL } from "@/lib/constants";
import { friendlyError, money, publicImage, slugify } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Availability, Product, PublishStatus, Section } from "@/lib/types";

type Form = {
  section: Section;
  category_id: string | null;
  name: string;
  brand: string;
  model: string;
  description: string;
  price: string;
  size_system_id: string | null;
  sizes: string[];
  colors: string[];
  measurements: string;
  availability: Availability;
  lead_time: string;
  featured: boolean;
  status: PublishStatus;
};

const EMPTY: Form = {
  section: "men", category_id: null, name: "", brand: "", model: "", description: "", price: "",
  size_system_id: null, sizes: [], colors: [], measurements: "", availability: "requiere_confirmacion",
  lead_time: "", featured: false, status: "borrador",
};

function MultiChips({ options, value, onChange, addLabel }: { options: string[]; value: string[]; onChange: (v: string[]) => void; addLabel: string }) {
  const [custom, setCustom] = useState("");
  const all = [...new Set([...options, ...value])];
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {all.map((o) => (
          <button key={o} type="button" aria-pressed={value.includes(o)} className="chip min-h-10 text-sm" onClick={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}>
            {o}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input className="field min-h-10 py-1 text-sm" placeholder={addLabel} value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); if (custom.trim()) { onChange([...new Set([...value, custom.trim()])]); setCustom(""); } }
        }} />
        <button type="button" className="btn btn-ghost min-h-10 px-3 text-sm" onClick={() => { if (custom.trim()) { onChange([...new Set([...value, custom.trim()])]); setCustom(""); } }}>
          Agregar
        </button>
      </div>
    </div>
  );
}

export default function ProductEditor({ id }: { id?: string }) {
  const sb = supabaseBrowser();
  const router = useRouter();
  const toast = useToast();
  const { data: lk } = useLookups();
  const [productId] = useState(() => id ?? crypto.randomUUID());
  const [form, setForm] = useState<Form>(EMPTY);
  const [images, setImages] = useState<EditableImage[]>([]);
  const original = useRef<EditableImage[]>([]);
  const [slug, setSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!id) return;
    sb.from("products").select("*, product_images(*)").eq("id", id).maybeSingle().then(({ data }) => {
      if (!data) {
        toast("No encontramos esta publicación", "bad");
        router.replace("/admin/catalogo");
        return;
      }
      const p = data as Product;
      setForm({
        section: p.section, category_id: p.category_id, name: p.name, brand: p.brand ?? "", model: p.model ?? "",
        description: p.description ?? "", price: p.price === null ? "" : String(p.price), size_system_id: p.size_system_id,
        sizes: p.sizes ?? [], colors: p.colors ?? [], measurements: p.measurements ?? "", availability: p.availability,
        lead_time: p.lead_time ?? "", featured: p.featured, status: p.status,
      });
      const imgs = (p.product_images ?? []).sort((a, b) => a.sort - b.sort).map((i) => ({ ...i, key: i.id }));
      setImages(imgs);
      original.current = imgs;
      setSlug(p.slug);
      setLoading(false);
    });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Avisar si hay cambios sin guardar
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setDirty(true); };
  const setImgs = (fn: (p: EditableImage[]) => EditableImage[]) => { setImages(fn); setDirty(true); };

  const category = lk?.categories.find((c) => c.id === form.category_id);
  const systemSizes = useMemo(() => (lk?.sizes ?? []).filter((s) => s.system_id === form.size_system_id).map((s) => s.label), [lk, form.size_system_id]);

  function pickCategory(cid: string) {
    const c = lk?.categories.find((x) => x.id === cid);
    setForm((f) => ({ ...f, category_id: cid, size_system_id: f.size_system_id ?? c?.default_size_system_id ?? null }));
    setDirty(true);
  }

  async function save(status: PublishStatus) {
    if (images.some((i) => i.uploading)) return toast("Espera a que terminen de subir las fotos", "bad");
    if (status === "publicado" && !images.length) return toast("Agrega al menos una foto para publicar", "bad");
    if (status === "publicado" && !form.name.trim()) return toast("Escribe un nombre para publicar", "bad");
    const price = form.price.trim() === "" ? null : Number(form.price.replace(/[^0-9.]/g, ""));
    if (price !== null && !Number.isFinite(price)) return toast("Revisa el precio", "bad");

    setSaving(true);
    const finalSlug = slug ?? `${slugify([form.brand, form.name || "producto", form.model].filter(Boolean).join(" ")) || "producto"}-${productId.slice(0, 5)}`;
    const row = {
      id: productId,
      slug: finalSlug,
      section: form.section,
      category_id: form.category_id,
      name: form.name.trim(),
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      description: form.description.trim() || null,
      price,
      size_system_id: form.size_system_id,
      sizes: form.sizes,
      colors: form.colors,
      measurements: form.measurements.trim() || null,
      availability: form.availability,
      lead_time: form.lead_time.trim() || null,
      featured: form.featured,
      status,
      ...(status === "publicado" && form.status !== "publicado" ? { published_at: new Date().toISOString() } : {}),
    };
    const { error } = await sb.from("products").upsert(row);
    if (error) {
      setSaving(false);
      return toast(friendlyError(error), "bad");
    }
    try {
      await persistImages({ table: "product_images", fk: "product_id", ownerId: productId, bucket: "catalogo", images, original: original.current });
    } catch (e) {
      setSaving(false);
      return toast(friendlyError(e), "bad");
    }
    setSaving(false);
    setDirty(false);
    setSlug(finalSlug);
    set("status", status);
    setDirty(false);
    toast(status === "publicado" ? "¡Publicado! Ya se ve en la tienda" : status === "oculto" ? "Publicación oculta" : "Borrador guardado");
    if (!id) router.replace(`/admin/catalogo/${productId}`);
    else {
      const { data } = await sb.from("product_images").select("*").eq("product_id", productId).order("sort");
      const imgs = (data ?? []).map((i) => ({ ...i, key: i.id }));
      original.current = imgs;
      setImages(imgs);
    }
  }

  async function duplicate() {
    const newId = crypto.randomUUID();
    const { data: p } = await sb.from("products").select("*").eq("id", productId).maybeSingle();
    if (!p) return toast("Guarda la publicación antes de duplicarla", "bad");
    const { id: _i, created_at: _c, updated_at: _u, published_at: _p, ...rest } = p; // eslint-disable-line @typescript-eslint/no-unused-vars
    const { error } = await sb.from("products").insert({ ...rest, id: newId, slug: `${p.slug.replace(/-[0-9a-f]{5}$/, "")}-${newId.slice(0, 5)}`, status: "borrador", name: `${p.name} (copia)`, featured: false });
    if (error) return toast(friendlyError(error), "bad");
    const { data: imgs } = await sb.from("product_images").select("path,thumb_path,width,height,sort").eq("product_id", productId);
    if (imgs?.length) await sb.from("product_images").insert(imgs.map((i) => ({ ...i, product_id: newId })));
    toast("Copia creada como borrador");
    router.push(`/admin/catalogo/${newId}`);
  }

  async function remove() {
    if (!confirm("¿Eliminar esta publicación? Esta acción no se puede deshacer.")) return;
    const paths = original.current.map((i) => i.path!).filter(Boolean);
    const { error } = await sb.from("products").delete().eq("id", productId);
    if (error) return toast(friendlyError(error), "bad");
    await removeUnreferenced("product_images", "catalogo", paths);
    toast("Publicación eliminada");
    router.replace("/admin/catalogo");
  }

  if (loading || !lk) return <div className="skeleton h-96 rounded-card" />;
  const isNew = !id;
  const coverSrc = images[0] ? images[0].preview ?? publicImage("catalogo", images[0].thumb_path ?? images[0].path) : null;

  return (
    <div className="pb-28">
      <PageHeader
        title={isNew ? "Crear publicación" : form.name || "Publicación"}
        subtitle={isNew ? undefined : `Estado: ${PUBLISH_LABEL[form.status]}`}
        back="/admin/catalogo"
        actions={
          !isNew && (
            <>
              {form.status === "publicado" && slug && (
                <Link href={`/${form.section}/producto/${slug}`} target="_blank" className="btn btn-ghost min-h-10 text-sm"><Icon name="external" size={16} /> Ver en tienda</Link>
              )}
              <button className="btn btn-ghost min-h-10 text-sm" onClick={duplicate}><Icon name="copy" size={16} /> Duplicar</button>
              <button className="btn btn-ghost min-h-10 text-sm text-bad" onClick={remove}><Icon name="trash" size={16} /> Eliminar</button>
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="card bg-white p-4 sm:p-5">
          <h2 className="mb-3 font-bold">Fotos</h2>
          <ImageManager bucket="catalogo" folder={`productos/${productId}`} images={images} onChange={setImgs} />
        </section>

        <section className="card space-y-5 bg-white p-4 sm:p-5">
          <div>
            <span className="label">Sección</span>
            <Segmented value={form.section} onChange={(v) => set("section", v)} options={[{ value: "men", label: "MEN" }, { value: "women", label: "WOMEN" }]} />
          </div>
          <div>
            <span className="label">Categoría</span>
            <div className="flex flex-wrap gap-2">
              {lk.categories.map((c) => (
                <button key={c.id} type="button" aria-pressed={form.category_id === c.id} className="chip min-h-10 text-sm" onClick={() => pickCategory(c.id)}>
                  {c.name}
                </button>
              ))}
              <Link href="/admin/configuracion?tab=categorias" className="chip min-h-10 text-sm text-muted">+ Nueva</Link>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="name">Nombre</label>
            <input id="name" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ej. Air Max 95 Triple Black" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="brand">Marca</label>
              <input id="brand" className="field" value={form.brand} onChange={(e) => set("brand", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="model">Modelo</label>
              <input id="model" className="field" value={form.model} onChange={(e) => set("model", e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="desc">Descripción</label>
            <textarea id="desc" className="field" value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="price">Precio de venta (MXN)</label>
            <input id="price" className="field" inputMode="decimal" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="Déjalo vacío si es “a consultar”" />
            {form.price && money(Number(form.price.replace(/[^0-9.]/g, ""))) && <p className="hint mt-1">Se mostrará: {money(Number(form.price.replace(/[^0-9.]/g, "")))}</p>}
          </div>
        </section>

        <section className="card space-y-5 bg-white p-4 sm:p-5">
          <h2 className="font-bold">Tallas y colores</h2>
          <div>
            <label className="label" htmlFor="system">Sistema de tallas</label>
            <select id="system" className="field" value={form.size_system_id ?? ""} onChange={(e) => { set("size_system_id", e.target.value || null); }}>
              <option value="">Sin tallas</option>
              {lk.systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          {form.size_system_id && (
            <div>
              <span className="label">Tallas que ofreces</span>
              <MultiChips options={systemSizes} value={form.sizes} onChange={(v) => set("sizes", v)} addLabel="Otra talla" />
            </div>
          )}
          <div>
            <span className="label">Colores</span>
            <MultiChips options={lk.colors.map((c) => c.name)} value={form.colors} onChange={(v) => set("colors", v)} addLabel="Otro color" />
          </div>
          <div>
            <label className="label" htmlFor="meas">Medidas <span className="font-normal text-muted">(opcional)</span></label>
            <textarea id="meas" className="field min-h-20" value={form.measurements} onChange={(e) => set("measurements", e.target.value)} placeholder="Ej. Largo 70 cm, ancho 55 cm" />
          </div>
        </section>

        <section className="card space-y-5 bg-white p-4 sm:p-5">
          <h2 className="font-bold">Disponibilidad</h2>
          <div className="grid gap-2">
            {(Object.keys(AVAILABILITY_LABEL) as Availability[]).map((a) => (
              <button key={a} type="button" aria-pressed={form.availability === a} className="chip justify-start text-left text-sm" onClick={() => set("availability", a)}>
                {AVAILABILITY_LABEL[a]}
              </button>
            ))}
            <p className="hint">Solo elige “Disponible” cuando lo hayas confirmado. Lo demás se vende como solicitud que confirmas antes de cobrar.</p>
          </div>
          <div>
            <label className="label" htmlFor="lead">Tiempo estimado</label>
            <input id="lead" className="field" value={form.lead_time} onChange={(e) => set("lead_time", e.target.value)} placeholder="Ej. 15 a 25 días hábiles" />
          </div>
          <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="Destacar en el inicio" />
        </section>
      </div>

      {/* Barra de acciones fija */}
      <div className="fixed inset-x-0 bottom-[60px] z-20 border-t border-line bg-white/95 p-3 backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
          <button className="btn btn-ghost min-h-11 text-sm" onClick={() => setPreview(true)}><Icon name="eye" size={18} /> Vista previa</button>
          {form.status === "publicado" && !isNew && (
            <button className="btn btn-ghost min-h-11 text-sm" disabled={saving} onClick={() => save("oculto")}><Icon name="eyeOff" size={18} /> Ocultar</button>
          )}
          <span className="ml-auto" />
          {form.status !== "publicado" && (
            <button className="btn btn-ghost min-h-11 text-sm" disabled={saving} onClick={() => save(form.status === "oculto" ? "oculto" : "borrador")}>
              {form.status === "oculto" ? "Guardar (oculto)" : "Guardar borrador"}
            </button>
          )}
          <button className="btn btn-primary min-h-11" disabled={saving} onClick={() => save("publicado")}>
            {saving ? "Guardando…" : form.status === "publicado" ? "Guardar cambios" : form.status === "oculto" ? "Volver a publicar" : "Publicar"}
          </button>
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Vista previa">
          <div data-section={form.section} className="mx-auto max-w-sm overflow-hidden rounded-card bg-bg text-fg">
            <div className="flex items-center justify-between border-b border-line px-4 py-3 text-sm">
              <b>Vista previa · {form.section.toUpperCase()}</b>
              <button onClick={() => setPreview(false)} className="flex h-10 w-10 items-center justify-center" aria-label="Cerrar"><Icon name="close" /></button>
            </div>
            <div className="p-4">
              <div className="aspect-[4/5] overflow-hidden rounded-card bg-surface-2">
                {coverSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverSrc} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              {form.brand && <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">{form.brand}</p>}
              <p className="font-display text-2xl">{form.name || "Sin nombre"}</p>
              <p className="mt-2 text-xl font-bold">{money(form.price === "" ? null : Number(form.price.replace(/[^0-9.]/g, ""))) ?? "Precio a consultar"}</p>
              <p className="text-sm text-muted">{AVAILABILITY_LABEL[form.availability]}{form.lead_time ? ` · ${form.lead_time}` : ""}</p>
              {category && <p className="text-sm text-muted">{category.name}</p>}
              {form.sizes.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{form.sizes.map((s) => <span key={s} className="chip min-h-9 text-xs">{s}</span>)}</div>}
              {form.colors.length > 0 && <p className="mt-2 text-sm">Colores: {form.colors.join(", ")}</p>}
              {form.description && <p className="mt-3 whitespace-pre-line text-sm text-muted">{form.description}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
