"use client";

import { useRef, useState } from "react";
import Icon from "@/components/ui/Icon";

export default function Gallery({ images, alt }: { images: { full: string; thumb: string }[]; alt: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const touch = useRef<number | null>(null);

  if (!images.length) {
    return <div className="flex aspect-square items-center justify-center rounded-card bg-surface-2 text-muted">Sin fotografías</div>;
  }
  const go = (n: number) => setI((n + images.length) % images.length);

  return (
    <div>
      <div
        className="relative aspect-square overflow-hidden rounded-card bg-surface-2 sm:aspect-[4/5]"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
          touch.current = null;
        }}
      >
        <button type="button" className="h-full w-full cursor-zoom-in" onClick={() => setZoom(true)} aria-label="Ver foto en grande">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[i].full} alt={`${alt} — foto ${i + 1} de ${images.length}`} className="h-full w-full object-cover" />
        </button>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(i - 1)} className="absolute left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white sm:flex" aria-label="Foto anterior">
              <Icon name="back" />
            </button>
            <button type="button" onClick={() => go(i + 1)} className="absolute right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 rotate-180 items-center justify-center rounded-full bg-black/50 text-white sm:flex" aria-label="Foto siguiente">
              <Icon name="back" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">
              {i + 1}/{images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {images.map((im, n) => (
            <button
              key={im.thumb}
              type="button"
              onClick={() => setI(n)}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-ui border-2 ${n === i ? "border-accent" : "border-transparent opacity-70"}`}
              aria-label={`Ver foto ${n + 1}`}
              aria-current={n === i}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" aria-label="Foto ampliada">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[i].full} alt={alt} className="max-h-full max-w-full object-contain" />
          <button type="button" onClick={() => setZoom(false)} className="absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white" aria-label="Cerrar">
            <Icon name="close" />
          </button>
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => go(i - 1)} className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white" aria-label="Foto anterior">
                <Icon name="back" />
              </button>
              <button type="button" onClick={() => go(i + 1)} className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 rotate-180 items-center justify-center rounded-full bg-white/15 text-white" aria-label="Foto siguiente">
                <Icon name="back" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
