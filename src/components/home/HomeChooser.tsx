"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Section } from "@/lib/types";

/**
 * Portada: fondo blanco, sin colores. Dos cuadros remarcados en negro:
 * M (Mujer → WOMEN) primero y H (Hombre → MEN) después.
 */
const OPTIONS: { section: Section; letter: string; label: string }[] = [
  { section: "women", letter: "M", label: "WOMEN" },
  { section: "men", letter: "H", label: "MEN" },
];

export default function HomeChooser() {
  const router = useRouter();
  const [chosen, setChosen] = useState<Section | null>(null);

  function go(s: Section) {
    if (chosen) return;
    setChosen(s);
    router.prefetch(`/${s}`);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push(`/${s}`), reduce ? 0 : 520);
  }

  const state = (s: Section) => (chosen === null ? "idle" : chosen === s ? "grow" : "shrink");

  return (
    <main className="flex h-dvh flex-col gap-3 bg-white p-3 text-black md:flex-row md:gap-4 md:p-4" aria-label="Elige tu tienda">
      <h1 className="sr-only">HYPE — elige WOMEN o MEN</h1>
      {OPTIONS.map((o) => (
        <button
          key={o.section}
          type="button"
          onClick={() => go(o.section)}
          data-state={state(o.section)}
          className="home-split group relative flex flex-1 flex-col items-center justify-center overflow-hidden border-2 border-black bg-white transition-colors hover:bg-black hover:text-white focus-visible:outline-offset-4"
          aria-label={`Entrar a ${o.label}`}
        >
          <span className="text-[38vw] font-black leading-none md:text-[22vw]" aria-hidden>
            {o.letter}
          </span>
          <span className="mt-2 text-xs font-bold tracking-[0.4em]" aria-hidden>
            {o.label}
          </span>
        </button>
      ))}
    </main>
  );
}
