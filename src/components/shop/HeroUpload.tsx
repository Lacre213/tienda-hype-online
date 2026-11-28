"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import Icon from "@/components/ui/Icon";
import { validateImageFile } from "@/lib/images";
import type { Section } from "@/lib/types";

/** Fotos elegidas en el inicio, que el formulario de solicitud recoge al abrirse. */
let pending: File[] = [];
export function takePendingPhotos(): File[] {
  const out = pending;
  pending = [];
  return out;
}

/** Cuadro del inicio: abre la galería del cliente y lo lleva al formulario con sus fotos. */
export default function HeroUpload({ section, className = "" }: { section: Section; className?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  function pick(list: FileList | null) {
    if (!list?.length) return;
    const files = Array.from(list).slice(0, 8);
    const bad = files.map(validateImageFile).find(Boolean);
    if (bad) alert(bad);
    pending = files.filter((f) => !validateImageFile(f));
    if (pending.length) router.push(`/${section}/buscar-por-foto`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`card flex aspect-square w-full flex-col items-center justify-center gap-3 p-4 text-center transition-colors hover:border-accent ${className}`}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-fg sm:h-16 sm:w-16">
          <Icon name="image" size={28} />
        </span>
        <span className="chrome-text text-base font-bold leading-tight sm:text-lg">Sube la foto de lo que buscas</span>
        <span className="text-xs text-muted sm:text-sm">Abre tu galería</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />
    </>
  );
}
