"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/constants";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Category, Color, FlowStatus, Size, SizeSystem } from "@/lib/types";

/* ---------- Avisos ---------- */
type Toast = { id: number; text: string; tone: "ok" | "bad" };
const ToastCtx = createContext<(text: string, tone?: "ok" | "bad") => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: "ok" | "bad" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto rounded-ui px-4 py-3 text-sm font-bold text-white shadow-lg ${t.tone === "ok" ? "bg-[#0a0a0a]" : "bg-bad"}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------- Encabezado de página ---------- */
export function PageHeader({ title, subtitle, back, actions }: { title: string; subtitle?: string; back?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {back && (
          <Link href={back} className="mb-1 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
            <Icon name="back" size={16} /> Volver
          </Link>
        )}
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Estado ---------- */
const TONES: Record<string, string> = {
  new: "bg-[#e8f0ff] text-[#1e4fa3]",
  work: "bg-[#fff4e0] text-[#8a5a00]",
  ok: "bg-[#e6f6ec] text-[#1f7a3d]",
  warn: "bg-[#fff0f0] text-[#b3261e]",
  bad: "bg-[#f3f3f3] text-[#b3261e]",
  muted: "bg-[#f0f0f0] text-[#6b6b6b]",
};
export function StatusBadge({ status }: { status: FlowStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${TONES[STATUS_TONE[status] ?? "muted"]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-3 text-sm font-semibold">
      <span className={`relative h-7 w-12 rounded-full transition-colors ${checked ? "bg-[#0a0a0a]" : "bg-line"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-6" : "left-1"}`} />
      </span>
      {label}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className="chip" onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, href, tone }: { label: string; value: number | string; href?: string; tone?: "alert" }) {
  const inner = (
    <>
      <p className={`text-3xl font-black ${tone === "alert" && Number(value) > 0 ? "text-bad" : ""}`}>{value}</p>
      <p className="mt-1 text-xs font-bold text-muted">{label}</p>
    </>
  );
  return href ? (
    <Link href={href} className="card block bg-white p-4 hover:border-[#0a0a0a]">{inner}</Link>
  ) : (
    <div className="card bg-white p-4">{inner}</div>
  );
}

export function Empty({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center bg-white px-6 py-12 text-center">
      <p className="text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="skeleton aspect-square rounded-card" />
      ))}
    </div>
  );
}

/* ---------- Datos de apoyo (categorías, tallas, colores) ---------- */
export type Lookups = { categories: Category[]; systems: SizeSystem[]; sizes: Size[]; colors: Color[] };

export function useLookups() {
  const [data, setData] = useState<Lookups | null>(null);
  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [c, s, z, k] = await Promise.all([
      sb.from("categories").select("*").order("sort"),
      sb.from("size_systems").select("*").order("sort"),
      sb.from("sizes").select("*").order("sort"),
      sb.from("colors").select("*").order("sort"),
    ]);
    setData({ categories: c.data ?? [], systems: s.data ?? [], sizes: z.data ?? [], colors: k.data ?? [] });
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { data, reload: load };
}
