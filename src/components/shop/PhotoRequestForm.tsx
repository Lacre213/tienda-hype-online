"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import PhotoPicker, { type PickedPhoto } from "./PhotoPicker";
import Icon from "@/components/ui/Icon";
import { uploadRequestPhoto } from "@/lib/images";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/format";
import { saveToken } from "./cart";
import { takePendingPhotos } from "./HeroUpload";
import type { Category, Color, Section, Size, SizeSystem } from "@/lib/types";

export default function PhotoRequestForm({
  section: initialSection,
  categories,
  systems,
  sizes,
  colors,
  initial,
}: {
  section: Section;
  categories: Category[];
  systems: SizeSystem[];
  sizes: Size[];
  colors: Color[];
  initial: { categoria?: string; marca?: string; modelo?: string };
}) {
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [section, setSection] = useState<Section>(initialSection);
  const [categoryId, setCategoryId] = useState<string>(categories.find((c) => c.slug === initial.categoria)?.id ?? "");
  const category = categories.find((c) => c.id === categoryId);
  const [systemId, setSystemId] = useState<string>(category?.default_size_system_id ?? "");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [otherColor, setOtherColor] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; token: string; section: Section } | null>(null);

  function chooseCategory(id: string) {
    setCategoryId(id);
    const c = categories.find((x) => x.id === id);
    if (c?.default_size_system_id) setSystemId(c.default_size_system_id);
    setSize("");
  }

  const systemSizes = useMemo(() => sizes.filter((s) => s.system_id === systemId), [sizes, systemId]);
  const system = systems.find((s) => s.id === systemId);

  function upload(p: PickedPhoto) {
    uploadRequestPhoto(p.file)
      .then((path) => setPhotos((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: "listo", path } : x))))
      .catch(() => setPhotos((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: "error" } : x))));
  }

  function addFiles(files: File[]) {
    const added = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
      status: "subiendo" as const,
    }));
    setPhotos((prev) => [...prev, ...added]);
    added.forEach(upload);
  }

  // Fotos elegidas desde el cuadro del inicio de la tienda.
  const tookPending = useRef(false);
  useEffect(() => {
    if (tookPending.current) return;
    tookPending.current = true;
    const files = takePendingPhotos();
    if (files.length) addFiles(files);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function replace(id: string, file: File) {
    const np: PickedPhoto = { id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), status: "subiendo" };
    setPhotos((prev) => prev.map((p) => (p.id === id ? np : p)));
    upload(np);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    if (!photos.length) return setError("Agrega al menos una fotografía.");
    if (photos.some((p) => p.status === "subiendo")) return setError("Espera a que terminen de subir las fotos.");
    if (photos.some((p) => p.status === "error")) return setError("Una foto no se subió. Reemplázala o elimínala.");
    if (!fd.get("consent")) return setError("Debes aceptar el aviso de privacidad para continuar.");

    setSending(true);
    const payload = {
      section,
      category_id: categoryId || null,
      brand: fd.get("brand"),
      model: fd.get("model"),
      description: fd.get("description"),
      size_system: system?.code ?? null,
      size: size || null,
      color: color === "__otro" ? otherColor : color || null,
      notes: fd.get("notes"),
      name: fd.get("name"),
      whatsapp: `${fd.get("cc") ?? ""}${String(fd.get("whatsapp") ?? "").replace(/\s+/g, "")}`,
      email: fd.get("email"),
      consent: true,
      website: fd.get("website"),
      photos: photos.map((p) => p.path),
    };
    const { data, error } = await supabaseBrowser().rpc("submit_request", { p: payload });
    setSending(false);
    if (error) return setError(friendlyError(error));
    saveToken("requests", data.token);
    setDone(data);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (done) {
    return (
      <div className="card mt-8 p-6 text-center" role="status">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-fg">
          <Icon name="check" size={28} />
        </span>
        <p className="mt-4 text-2xl font-bold">¡Recibimos tu solicitud!</p>
        <p className="mt-2 text-muted">Tu número de solicitud es</p>
        <p className="font-display mt-1 text-4xl">{done.code}</p>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted">
          Vamos a buscar tu producto con nuestros proveedores. Cuando tengamos opciones te avisaremos por WhatsApp o correo.
          No se realizó ningún cobro.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={`/${done.section}/solicitud/${done.token}`} className="btn btn-primary">Ver mi solicitud</Link>
          <button type="button" className="btn btn-ghost" onClick={() => { setDone(null); setPhotos([]); }}>Enviar otra</button>
        </div>
        <p className="hint mt-4">Guarda este enlace: es tu acceso privado para ver la propuesta.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-8" noValidate>
      <section aria-labelledby="f-fotos">
        <h2 id="f-fotos" className="mb-3 text-lg font-bold">1. Fotografías <span className="text-bad">*</span></h2>
        <PhotoPicker photos={photos} onAdd={addFiles} onRemove={(id) => setPhotos((p) => p.filter((x) => x.id !== id))} onReplace={replace} />
      </section>

      <section aria-labelledby="f-prod" className="space-y-4">
        <h2 id="f-prod" className="text-lg font-bold">2. ¿Qué buscas?</h2>
        <div>
          <span className="label">Sección</span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {(["men", "women"] as Section[]).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={section === s} className="chip" onClick={() => setSection(s)}>
                {s.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">Categoría</span>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {categories.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={categoryId === c.id} className="chip" onClick={() => chooseCategory(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="brand">Marca <span className="font-normal text-muted">(opcional)</span></label>
            <input id="brand" name="brand" defaultValue={initial.marca} className="field" maxLength={80} />
          </div>
          <div>
            <label className="label" htmlFor="model">Modelo <span className="font-normal text-muted">(opcional)</span></label>
            <input id="model" name="model" defaultValue={initial.modelo} className="field" maxLength={120} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="description">Descripción</label>
          <textarea id="description" name="description" className="field" maxLength={1500} placeholder="Cuéntanos lo que buscas: material, detalles, edición…" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="system">Sistema de tallas</label>
            <select id="system" className="field" value={systemId} onChange={(e) => { setSystemId(e.target.value); setSize(""); }}>
              <option value="">Selecciona</option>
              {systems.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="size">Talla</label>
            <select id="size" className="field" value={size} onChange={(e) => setSize(e.target.value)} disabled={!systemId}>
              <option value="">{systemId ? "Selecciona tu talla" : "Elige primero el sistema"}</option>
              {systemSizes.map((s) => (
                <option key={s.id} value={s.label}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="color">Color</label>
          <select id="color" className="field" value={color} onChange={(e) => setColor(e.target.value)}>
            <option value="">Selecciona</option>
            {colors.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
            <option value="__otro">Otro…</option>
          </select>
          {color === "__otro" && (
            <input className="field mt-2" placeholder="Escribe el color" value={otherColor} onChange={(e) => setOtherColor(e.target.value)} maxLength={60} />
          )}
        </div>
        <div>
          <label className="label" htmlFor="notes">Observaciones <span className="font-normal text-muted">(opcional)</span></label>
          <textarea id="notes" name="notes" className="field" maxLength={1500} />
        </div>
      </section>

      <section aria-labelledby="f-contacto" className="space-y-4">
        <h2 id="f-contacto" className="text-lg font-bold">3. Tus datos de contacto</h2>
        <div>
          <label className="label" htmlFor="name">Nombre completo <span className="text-bad">*</span></label>
          <input id="name" name="name" required autoComplete="name" className="field" maxLength={120} />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">WhatsApp <span className="text-bad">*</span></label>
          <div className="flex gap-2">
            <select name="cc" className="field w-28 shrink-0" defaultValue="+52" aria-label="Código de país">
              <option value="+52">🇲🇽 +52</option>
              <option value="+1">🇺🇸 +1</option>
              <option value="+57">🇨🇴 +57</option>
              <option value="+34">🇪🇸 +34</option>
              <option value="+54">🇦🇷 +54</option>
              <option value="+56">🇨🇱 +56</option>
              <option value="+51">🇵🇪 +51</option>
              <option value="">Otro</option>
            </select>
            <input id="whatsapp" name="whatsapp" required inputMode="tel" autoComplete="tel-national" className="field" placeholder="10 dígitos" maxLength={20} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">Correo electrónico <span className="text-bad">*</span></label>
          <input id="email" name="email" type="email" required autoComplete="email" className="field" maxLength={160} />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" />
          <span>
            Acepto el{" "}
            <Link href={`/${section}/info/privacidad`} target="_blank" className="font-bold underline underline-offset-4">aviso de privacidad</Link>{" "}
            y autorizo el uso de mis datos y fotografías solo para atender esta solicitud.
          </span>
        </label>
      </section>

      {error && <p className="rounded-ui border border-bad p-3 text-sm font-bold text-bad" role="alert">{error}</p>}

      <button type="submit" className="btn btn-primary w-full" disabled={sending}>
        {sending ? "Enviando…" : "Enviar solicitud"}
      </button>
      <p className="hint text-center">No pedimos pagos en este paso.</p>
    </form>
  );
}
