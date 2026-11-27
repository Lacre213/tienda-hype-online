"use client";

import { useEffect } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Registra un evento anónimo (vistas) para las estadísticas del negocio. */
export default function EventPing({ type, section, product, category }: { type: string; section: string; product?: string | null; category?: string | null }) {
  useEffect(() => {
    const key = `ev:${type}:${product ?? ""}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* ignorar */
    }
    supabaseBrowser()
      .rpc("log_event", { p_type: type, p_section: section, p_product: product ?? null, p_category: category ?? null })
      .then(() => {});
  }, [type, section, product, category]);
  return null;
}
