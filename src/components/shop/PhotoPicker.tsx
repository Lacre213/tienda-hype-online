"use client";

import { useRef } from "react";
import Icon from "@/components/ui/Icon";
import { validateImageFile } from "@/lib/images";

export type PickedPhoto = {
  id: string;
  file: File;
  preview: string;
  status: "subiendo" | "listo" | "error";
  path?: string;
};

/**
 * Selector de fotos para clientes: cámara, galería, vista previa,
 * eliminar y reemplazar.
 */
export default function PhotoPicker({
  photos,
  onAdd,
  onRemove,
  onReplace,
  max = 8,
}: {
  photos: PickedPhoto[];
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  onReplace: (id: string, file: File) => void;
  max?: number;
}) {
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const repRef = useRef<HTMLInputElement>(null);
  const replacing = useRef<string | null>(null);

  function pick(list: FileList | null) {
    if (!list) return;
    const files = Array.from(list).slice(0, max - photos.length);
    const bad = files.map(validateImageFile).find(Boolean);
    if (bad) alert(bad);
    onAdd(files.filter((f) => !validateImageFile(f)));
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn btn-primary whitespace-nowrap px-3" onClick={() => camRef.current?.click()} disabled={photos.length >= max}>
          <Icon name="camera" size={18} /> Cámara
        </button>
        <button type="button" className="btn btn-ghost whitespace-nowrap px-3" onClick={() => galRef.current?.click()} disabled={photos.length >= max}>
          <Icon name="image" size={18} /> Galería
        </button>
      </div>
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      <input
        ref={repRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && replacing.current && !validateImageFile(f)) onReplace(replacing.current, f);
          replacing.current = null;
          e.target.value = "";
        }}
      />

      {photos.length > 0 && (
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className="relative aspect-square overflow-hidden rounded-ui bg-surface-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
              {p.status === "subiendo" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-bold text-white">Subiendo…</span>
              )}
              {p.status === "error" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/60 p-2 text-center text-xs font-bold text-white">
                  No se subió. Reemplázala.
                </span>
              )}
              <div className="absolute inset-x-1 bottom-1 flex justify-between">
                <button
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white"
                  onClick={() => { replacing.current = p.id; repRef.current?.click(); }}
                  aria-label={`Reemplazar foto ${i + 1}`}
                >
                  <Icon name="refresh" size={16} />
                </button>
                <button
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white"
                  onClick={() => onRemove(p.id)}
                  aria-label={`Eliminar foto ${i + 1}`}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="hint mt-2">{photos.length}/{max} fotos. Puedes enviar varias desde distintos ángulos.</p>
    </div>
  );
}
