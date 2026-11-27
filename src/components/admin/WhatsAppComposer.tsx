"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import { waLink } from "@/lib/format";
import { useToast } from "./ui";

/** Mensaje de WhatsApp listo para copiar o abrir. El administrador puede editarlo antes de enviarlo. */
export default function WhatsAppComposer({ phone, text, title = "Mensaje de WhatsApp" }: { phone: string; text: string; title?: string }) {
  const toast = useToast();
  const [value, setValue] = useState(text);
  useEffect(() => setValue(text), [text]);

  return (
    <div className="card bg-white p-4">
      <p className="mb-2 flex items-center gap-2 font-bold"><Icon name="whatsapp" size={18} /> {title}</p>
      <textarea className="field min-h-40 text-sm" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-ghost min-h-10 text-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              toast("Mensaje copiado");
            } catch {
              toast("No se pudo copiar. Selecciona el texto y cópialo.", "bad");
            }
          }}
        >
          <Icon name="copy" size={16} /> Copiar
        </button>
        {phone && (
          <a href={waLink(phone, value)} target="_blank" rel="noopener noreferrer" className="btn btn-primary min-h-10 text-sm">
            <Icon name="whatsapp" size={16} /> Abrir WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes("localhost")
    ? process.env.NEXT_PUBLIC_SITE_URL
    : typeof window !== "undefined" ? window.location.origin : ""
  ).replace(/\/$/, "");
}
