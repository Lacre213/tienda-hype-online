"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Section } from "@/lib/types";

/**
 * Portada: únicamente MEN y WOMEN. Fondo blanco. Al elegir, la mitad
 * seleccionada se expande y se entra a la tienda correspondiente.
 */
export default function HomeChooser({ menImage, womenImage }: { menImage: string | null; womenImage: string | null }) {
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
    <main className="flex h-dvh flex-col gap-3 bg-white p-3 md:flex-row md:gap-4 md:p-4" aria-label="Elige tu tienda">
      <h1 className="sr-only">HYPE — elige MEN o WOMEN</h1>

      <button
        type="button"
        onClick={() => go("men")}
        data-state={state("men")}
        className="home-split group relative flex-1 overflow-hidden rounded-[4px] bg-[#080808] text-left focus-visible:outline-offset-4"
        aria-label="Entrar a MEN"
      >
        {menImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={menImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-[1.03]" />
        ) : (
          <div className="men-concrete men-grain absolute inset-0" aria-hidden>
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="men-brushed absolute left-[12%] right-[12%] top-1/2 h-px opacity-60" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" aria-hidden />
        <span
          className="men-chrome-text absolute bottom-5 left-5 text-[22vw] leading-[0.85] tracking-tight md:bottom-8 md:left-8 md:text-[11vw]"
          style={{ fontFamily: "var(--font-anton)" }}
        >
          MEN
        </span>
      </button>

      <button
        type="button"
        onClick={() => go("women")}
        data-state={state("women")}
        className="home-split group relative flex-1 overflow-hidden rounded-[28px] bg-[#fff8fc] text-left focus-visible:outline-offset-4"
        aria-label="Entrar a WOMEN"
      >
        {womenImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={womenImage} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        ) : (
          <div className="women-candy women-fluff absolute inset-0" aria-hidden />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#f7b7d2]/50 via-transparent to-transparent" aria-hidden />
        <span
          className="women-chrome-text absolute bottom-5 right-5 text-[17vw] leading-[0.9] md:bottom-8 md:right-8 md:text-[8.5vw]"
          style={{ fontFamily: "var(--font-bagel)" }}
        >
          WOMEN
        </span>
      </button>
    </main>
  );
}
