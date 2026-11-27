"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ImageManager, { persistImages, removeUnreferenced, type EditableImage } from "./ImageManager";
import { PageHeader, Segmented, Toggle, useLookups, useToast } from "./ui";
import Icon from "@/components/ui/Icon";
import { PUBLISH_LABEL } from "@/lib/constants";
import { friendlyError } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { PublishStatus, Section, SoldReference } from "@/lib/types";

type Form = {
  section: Section; category_id: string | null; name: string; brand: string; model: string;
  description: string; sold_on: string; featured: boolean; status: PublishStatus;
};
const EMPTY: Form = { section: "men", category_id: null, name: "", brand: "", model: "", description: "", sold_on: "", featured: false, status: "borrador" };

export default function ReferenceEditor({ id }: { id?: string }) {
  const sb = supabaseBrowser();
  const router = useRouter();
  const toast = useToast();
  const { data: lk } = useLookups();
  const [refId] = useState(() => id ?? crypto.randomUUID());
  const [form, setForm] = useState<Form>(EMPTY);
  const [images, setImages] = useState<EditableImage[]>([]);
  const original = useRef<EditableImage[]>([]);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    sb.from("sold_references").select("*, reference_images(*)").eq("id", id).maybeSingle().then(({ data }) => {
      if (!data) {
        router.replace("/admin/referencias");
        return;
      }
      const r = data as SoldReference;
      setForm({
        section: r.section, category_id: r.category_id, name: r.name, brand: r.brand ?? "", model: r.model ?? "",
        description: r.description ?? "", sold_on: r.sold_on ?? "", featured: r.featured, status: r.status,
      });
      const imgs = (r.reference_images ?? []).sort((a, b) => a.sort - b.sort).map((i) => ({ ...i, key: i.id }));
      setImages(imgs);
      original.current = imgs;
      setLoading(false);
    });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save(status: PublishStatus) {
    if (images.some((i) => i.uploading)) return toast("Espera a que terminen de subir las fotos", "bad");
    if (status === "publicado" && !images.length) return toast("Agrega al menos una foto para publicar", "bad");
    if (status === "publicado" && !form.name.trim()) return toast("Escribe el nombre del producto", "bad");
    setSaving(true);
    const { error } = await sb.from("sold_references").upsert({
      id: refId, section: form.section, category_id: form.category_id, name: form.name.trim(),
      brand: form.brand.trim() || null, model: form.model.trim() || null, description: form.description.trim() || null,
      sold_on: form.sold_on || null, featured: form.featured, status,
    });
    if (error) {
      setSaving(false);
      return toast(friendlyError(error), "bad");
    }
    try {
      await persistImages({ table: "reference_images", fk: "reference_id", ownerId: refId, bucket: "referencias", images, original: original.current });
    } catch (e) {
      setSaving(false);
      return toast(friendlyError(e), "bad");
    }
    setSaving(false);
    set("status", status);
    toast(status === "publicado" ? "Referencia publicada" : status === "oculto" ? "Referencia oculta" : "Borrador guardado");
    if (!id) router.replace(`/admin/referencias/${refId}`);
    else {
      const { data } = await sb.from("reference_images").select("*").eq("reference_id", refId).order("sort");
      const imgs = (data ?? []).map((i) => ({ ...i, key: i.id }));
      original.current = imgs;
      setImages(imgs);
    }
  }

  async function remove() {
    if (!confirm("¿Eliminar esta referencia? Esta acción no se puede deshacer.")) return;
    const paths = original.current.map((i) => i.path!).filter(Boolean);
    const { error } = await sb.from("sold_references").delete().eq("id", refId);
    if (error) return toast(friendlyError(error), "bad");
    await removeUnreferenced("reference_images", "referencias", paths);
    toast("Referencia eliminada");
    router.replace("/admin/referencias");
  }

  if (loading || !lk) return <div className="skeleton h-96 rounded-card" />;

  return (
    <div className="pb-28">
      <PageHeader
        title={id ? form.name || "Referencia" : "Crear referencia"}
        subtitle={id ? `Estado: ${PUBLISH_LABEL[form.status]}` : "Un producto que ya conseguiste y entregaste."}
        back="/admin/referencias"
        actions={id && (
          <>
            {form.status === "publicado" && <Link href={`/${form.section}/referencias/${refId}`} target="_blank" className="btn btn-ghost min-h-10 text-sm"><Icon name="external" size={16} /> Ver</Link>}
            <button className="btn btn-ghost min-h-10 text-sm text-bad" onClick={remove}><Icon name="trash" size={16} /> Eliminar</button>
          </>
        )}
      />
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="card bg-white p-4 sm:p-5">
          <h2 className="mb-3 font-bold">Fotos</h2>
          <ImageManager bucket="referencias" folder={`referencias/${refId}`} images={images} onChange={setImages} />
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
                <button key={c.id} type="button" aria-pressed={form.category_id === c.id} className="chip min-h-10 text-sm" onClick={() => set("category_id", c.id)}>{c.name}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="name">Nombre del producto</label>
            <input id="name" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} />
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
            <label className="label" htmlFor="desc">Descripción <span className="font-normal text-muted">(opcional)</span></label>
            <textarea id="desc" className="field" value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="sold">Fecha de venta <span className="font-normal text-muted">(opcional, no se muestra al público)</span></label>
            <input id="sold" type="date" className="field" value={form.sold_on} onChange={(e) => set("sold_on", e.target.value)} />
          </div>
          <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="Destacar" />
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-[60px] z-20 border-t border-line bg-white/95 p-3 backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
          {form.status === "publicado" && id && <button className="btn btn-ghost min-h-11 text-sm" disabled={saving} onClick={() => save("oculto")}>Ocultar</button>}
          <span className="ml-auto" />
          {form.status !== "publicado" && <button className="btn btn-ghost min-h-11 text-sm" disabled={saving} onClick={() => save(form.status === "oculto" ? "oculto" : "borrador")}>Guardar borrador</button>}
          <button className="btn btn-primary min-h-11" disabled={saving} onClick={() => save("publicado")}>
            {saving ? "Guardando…" : form.status === "publicado" ? "Guardar cambios" : "Publicar"}
          </button>
        </div>
      </div>
    </div>
  );
}
