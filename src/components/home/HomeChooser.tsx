"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { Section } from "@/lib/types";

/**
 * Portada: fondo blanco, sin colores. Dos cuadros remarcados en negro:
 * M (Mujer → WOMEN) primero y H (Hombre → MEN) después.
 * Al pasar el cursor por la H se ve el diseño de MEN (fibra de carbono,
 * logos y marco verde) y aparece "para caballeros". En la M, el de WOMEN
 * (algodón de azúcar, logos negros y marco rosa) y aparece "para damas".
 */
const OPTIONS: { section: Section; letter: string; label: string; hint: string }[] = [
  { section: "women", letter: "M", label: "WOMEN", hint: "para damas" },
  { section: "men", letter: "H", label: "MEN", hint: "para caballeros" },
];

// Se activa al pasar el cursor, al enfocar con teclado o al elegirla (en celular, al tocarla)
const ON = "group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[state=grow]:opacity-100";
const OFF = "group-hover:opacity-0 group-focus-visible:opacity-0 group-data-[state=grow]:opacity-0";

/** H de MEN: negra normalmente; con fibra de carbono, logos y marco verde al pasar el cursor. */
function LetterH() {
  const id = useId().replace(/:/g, "");
  const text = (props: React.SVGProps<SVGTextElement>) => (
    <text x="55" y="95" {...props}>
      H
    </text>
  );
  return (
    <svg viewBox="0 0 110 100" className="h-[30vw] w-auto md:h-[17.5vw]" aria-hidden>
      <defs>
        <pattern id={`w${id}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
          <image href="/textures/carbon-weave.svg" width="7" height="7" />
        </pattern>
        <pattern id={`l${id}`} width="28.6" height="28.65" patternUnits="userSpaceOnUse" x="7.5" y="7">
          <image href="/brand/patron-logo-fondo-verde.svg" width="28.6" height="28.65" />
        </pattern>
      </defs>
      <g fontSize="128" fontWeight="900" textAnchor="middle" style={{ fontFamily: "var(--font-archivo), Arial, sans-serif" }}>
        <g className={`transition-opacity duration-300 ${OFF}`}>{text({ fill: "#000" })}</g>
        <g className={`opacity-0 transition-opacity duration-300 ${ON}`}>
          {text({ fill: `url(#w${id})` })}
          {text({ fill: "rgb(0 0 0 / 0.82)" })}
          {text({ fill: `url(#l${id})` })}
          {text({ fill: "none", stroke: "#6fa81c", strokeWidth: 1.6, strokeLinejoin: "round" })}
        </g>
      </g>
    </svg>
  );
}

/** M de WOMEN: negra normalmente; con algodón de azúcar, logos negros y marco rosa al pasar el cursor. */
function LetterM() {
  const id = useId().replace(/:/g, "");
  const text = (props: React.SVGProps<SVGTextElement>) => (
    <text x="65" y="95" {...props}>
      M
    </text>
  );
  return (
    <svg viewBox="0 0 130 100" className="h-[30vw] w-auto md:h-[17.5vw]" aria-hidden>
      <defs>
        <pattern id={`c${id}`} width="130" height="100" patternUnits="userSpaceOnUse">
          <image href="/textures/algodon-rosa.jpg" width="130" height="100" preserveAspectRatio="xMidYMid slice" />
        </pattern>
        <pattern id={`l${id}`} width="28.6" height="28.65" patternUnits="userSpaceOnUse" x="7.5" y="7">
          <image href="/brand/patron-logo-fondo-rosa.svg" width="28.6" height="28.65" />
        </pattern>
      </defs>
      <g fontSize="128" fontWeight="900" textAnchor="middle" style={{ fontFamily: "var(--font-archivo), Arial, sans-serif" }}>
        <g className={`transition-opacity duration-300 ${OFF}`}>{text({ fill: "#000" })}</g>
        <g className={`opacity-0 transition-opacity duration-300 ${ON}`}>
          {text({ fill: `url(#c${id})` })}
          {text({ fill: `url(#l${id})` })}
          {text({ fill: "none", stroke: "#e5417d", strokeWidth: 1.6, strokeLinejoin: "round" })}
        </g>
      </g>
    </svg>
  );
}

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
      {OPTIONS.map((o) => {
        const men = o.section === "men";
        return (
          <button
            key={o.section}
            type="button"
            onClick={() => go(o.section)}
            data-state={state(o.section)}
            className={`home-split group relative flex flex-1 flex-col items-center justify-center overflow-hidden border-2 border-black bg-white transition-colors duration-300 focus-visible:outline-offset-4 ${
              men
                ? "hover:bg-black focus-visible:bg-black data-[state=grow]:bg-black"
                : "hover:bg-black focus-visible:bg-black data-[state=grow]:bg-black"
            }`}
            aria-label={`Entrar a ${o.label}, ${o.hint}`}
          >
            {men ? <LetterH /> : <LetterM />}
            <span
              className={`absolute inset-x-0 bottom-[7%] text-center text-sm font-bold uppercase tracking-[0.35em] opacity-0 transition-opacity duration-300 md:text-base ${ON} ${
                men ? "text-[#6fa81c]" : "text-[#e5417d]"
              }`}
              aria-hidden
            >
              {o.hint}
            </span>
          </button>
        );
      })}
    </main>
  );
}
