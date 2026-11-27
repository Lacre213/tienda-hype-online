"use client";

import { useRef } from "react";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Icon from "@/components/ui/Icon";
import { publicImage } from "@/lib/format";
import { uploadOptimized, validateImageFile } from "@/lib/images";
import { useToast } from "./ui";

export type EditableImage = {
  key: string;
  id?: string;
  path?: string;
  thumb_path?: string | null;
  width?: number | null;
  height?: number | null;
  preview?: string;
  uploading?: boolean;
};

export function useDndSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

function Thumb({
  img, index, bucket, onRemove, onCover, onReplace,
}: {
  img: EditableImage; index: number; bucket: string;
  onRemove: () => void; onCover: () => void; onReplace: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: img.key });
  const src = img.preview ?? publicImage(bucket, img.thumb_path ?? img.path);
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}
      className={`relative aspect-square touch-manipulation overflow-hidden rounded-ui bg-surface-2 ${isDragging ? "opacity-80 shadow-xl" : ""} ${index === 0 ? "ring-2 ring-[#0a0a0a] ring-offset-2" : ""}`}
    >
      <div {...attributes} {...listeners} className="h-full w-full cursor-grab active:cursor-grabbing" aria-label={`Foto ${index + 1}. Arrastra para reordenar`}>
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="pointer-events-none h-full w-full object-cover" draggable={false} />
        )}
      </div>
      {img.uploading && <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-bold text-white">Subiendo…</span>}
      {index === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-[#0a0a0a] px-1.5 py-0.5 text-[10px] font-bold text-white">PORTADA</span>}
      <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
        {index !== 0 ? (
          <button type="button" onClick={onCover} className="flex h-8 items-center rounded-full bg-black/70 px-2 text-[10px] font-bold text-white" aria-label="Usar como portada">
            Portada
          </button>
        ) : <span />}
        <span className="flex gap-1">
          <button type="button" onClick={onReplace} className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white" aria-label="Reemplazar foto">
            <Icon name="refresh" size={14} />
          </button>
          <button type="button" onClick={onRemove} className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white" aria-label="Quitar foto">
            <Icon name="trash" size={14} />
          </button>
        </span>
      </div>
    </li>
  );
}

/**
 * Administrador de fotos estilo Instagram: subir varias, cámara, miniaturas,
 * arrastrar para ordenar, elegir portada (la primera), quitar y reemplazar.
 */
export default function ImageManager({
  bucket, folder, images, onChange, max = 15,
}: {
  bucket: string; folder: string; images: EditableImage[]; onChange: (fn: (prev: EditableImage[]) => EditableImage[]) => void; max?: number;
}) {
  const toast = useToast();
  const sensors = useDndSensors();
  const galRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const repRef = useRef<HTMLInputElement>(null);
  const replaceKey = useRef<string | null>(null);

  function startUpload(file: File, key: string) {
    uploadOptimized(bucket, folder, file)
      .then((up) => onChange((prev) => prev.map((x) => (x.key === key ? { ...x, ...up, uploading: false } : x))))
      .catch(() => {
        toast("No se pudo subir una foto. Intenta de nuevo.", "bad");
        onChange((prev) => prev.filter((x) => x.key !== key));
      });
  }

  function add(list: FileList | null) {
    if (!list) return;
    const files = Array.from(list).slice(0, Math.max(0, max - images.length));
    const ok = files.filter((f) => {
      const err = validateImageFile(f);
      if (err) toast(err, "bad");
      return !err;
    });
    const items = ok.map((f) => ({ key: crypto.randomUUID(), preview: URL.createObjectURL(f), uploading: true }));
    onChange((prev) => [...prev, ...items]);
    ok.forEach((f, i) => startUpload(f, items[i].key));
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    onChange((prev) => {
      const from = prev.findIndex((x) => x.key === active.id);
      const to = prev.findIndex((x) => x.key === over.id);
      return arrayMove(prev, from, to);
    });
  }

  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={images.map((i) => i.key)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {images.map((img, i) => (
              <Thumb
                key={img.key}
                img={img}
                index={i}
                bucket={bucket}
                onRemove={() => onChange((prev) => prev.filter((x) => x.key !== img.key))}
                onCover={() => onChange((prev) => [img, ...prev.filter((x) => x.key !== img.key)])}
                onReplace={() => { replaceKey.current = img.key; repRef.current?.click(); }}
              />
            ))}
            {images.length < max && (
              <li className="aspect-square">
                <button type="button" onClick={() => galRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-ui border-2 border-dashed border-line bg-white text-xs font-bold text-muted hover:border-[#0a0a0a] hover:text-fg">
                  <Icon name="plus" /> Agregar fotos
                </button>
              </li>
            )}
          </ul>
        </SortableContext>
      </DndContext>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost min-h-10 text-sm" onClick={() => camRef.current?.click()}>
          <Icon name="camera" size={18} /> Cámara
        </button>
        <button type="button" className="btn btn-ghost min-h-10 text-sm" onClick={() => galRef.current?.click()}>
          <Icon name="image" size={18} /> Galería
        </button>
        <p className="hint self-center">La primera foto es la portada. Arrastra para cambiar el orden.</p>
      </div>

      <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <input
        ref={repRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          const key = replaceKey.current;
          e.target.value = "";
          if (!f || !key) return;
          const err = validateImageFile(f);
          if (err) return toast(err, "bad");
          const nk = crypto.randomUUID();
          onChange((prev) => prev.map((x) => (x.key === key ? { key: nk, preview: URL.createObjectURL(f), uploading: true } : x)));
          startUpload(f, nk);
        }}
      />
    </div>
  );
}

/**
 * Borra del almacenamiento las fotos (y miniaturas) que ya no usa ninguna
 * publicación. Las publicaciones duplicadas comparten archivos, por eso se revisa.
 */
export async function removeUnreferenced(table: string, bucket: string, paths: string[]) {
  const { supabaseBrowser } = await import("@/lib/supabase/client");
  const sb = supabaseBrowser();
  if (!paths.length) return;
  const { data } = await sb.from(table).select("path").in("path", paths);
  const still = new Set((data ?? []).map((r: { path: string }) => r.path));
  const gone = paths.filter((p) => !still.has(p));
  if (!gone.length) return;
  const thumbs = gone.map((p) => p.replace(/\.(webp|jpg)$/, "-t.$1"));
  // Las miniaturas se guardan con el mismo nombre + "-t"; se intentan ambos formatos.
  const alt = gone.flatMap((p) => [p.replace(/\.(webp|jpg)$/, "-t.webp"), p.replace(/\.(webp|jpg)$/, "-t.jpg")]);
  await sb.storage.from(bucket).remove([...new Set([...gone, ...thumbs, ...alt])]);
}

/** Sincroniza la tabla de imágenes con la lista editada y borra los archivos que ya no se usan. */
export async function persistImages(opts: {
  table: "product_images" | "reference_images" | "alternative_images";
  fk: "product_id" | "reference_id" | "alternative_id";
  ownerId: string;
  bucket: string;
  images: EditableImage[];
  original: EditableImage[];
}) {
  const { supabaseBrowser } = await import("@/lib/supabase/client");
  const sb = supabaseBrowser();
  const ready = opts.images.filter((i) => i.path && !i.uploading);
  const keepIds = new Set(ready.filter((i) => i.id).map((i) => i.id));
  const removed = opts.original.filter((o) => o.id && !keepIds.has(o.id));
  if (removed.length) {
    await sb.from(opts.table).delete().in("id", removed.map((r) => r.id!));
    await removeUnreferenced(opts.table, opts.bucket, removed.map((r) => r.path!));
  }
  const rows = ready.map((img, sort) => {
    const row: Record<string, unknown> = { [opts.fk]: opts.ownerId, path: img.path, thumb_path: img.thumb_path ?? null, sort };
    if (opts.table !== "alternative_images") {
      row.width = img.width ?? null;
      row.height = img.height ?? null;
    }
    if (img.id) row.id = img.id;
    return row;
  });
  const existing = rows.filter((r) => r.id);
  const fresh = rows.filter((r) => !r.id);
  if (existing.length) {
    const { error } = await sb.from(opts.table).upsert(existing);
    if (error) throw error;
  }
  if (fresh.length) {
    const { error } = await sb.from(opts.table).insert(fresh);
    if (error) throw error;
  }
}
