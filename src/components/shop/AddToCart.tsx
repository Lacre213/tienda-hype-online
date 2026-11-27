"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { useCart, type CartItem } from "./cart";
import { supabaseBrowser } from "@/lib/supabase/client";

type Base = Omit<CartItem, "key" | "quantity" | "size" | "color">;

export default function AddToCart({ product, sizeSystem }: { product: Base; sizeSystem: string | null }) {
  const { add } = useCart();
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [color, setColor] = useState<string | null>(product.colors.length === 1 ? product.colors[0] : null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const unavailable = product.availability === "no_disponible";
  const needsConfirmation = product.availability !== "confirmada" || product.price === null;

  function onAdd() {
    if (product.sizes.length && !size) return setError("Selecciona una talla.");
    if (product.colors.length && !color) return setError("Selecciona un color.");
    setError(null);
    add({ ...product, size, color }, qty);
    setAdded(true);
    supabaseBrowser().rpc("log_event", { p_type: "agregar_carrito", p_section: product.section, p_product: product.product_id }).then(() => {});
  }

  if (unavailable) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">Este producto no está disponible en este momento.</p>
        <Link href={`/${product.section}/buscar-por-foto`} className="btn btn-primary w-full">
          <Icon name="camera" size={20} /> Pedir que lo busquemos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {product.sizes.length > 0 && (
        <fieldset>
          <legend className="label">
            Talla {sizeSystem && <span className="font-normal text-muted">({sizeSystem})</span>}
          </legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {product.sizes.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={size === s} className="chip" onClick={() => { setSize(s); setAdded(false); }}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {product.colors.length > 0 && (
        <fieldset>
          <legend className="label">Color</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {product.colors.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={color === c} className="chip" onClick={() => { setColor(c); setAdded(false); }}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex items-center gap-3">
        <span className="label mb-0">Cantidad</span>
        <div className="flex items-center rounded-ui border border-line">
          <button type="button" className="flex h-11 w-11 items-center justify-center" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos">
            <Icon name="minus" size={18} />
          </button>
          <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
          <button type="button" className="flex h-11 w-11 items-center justify-center" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Más">
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>

      {error && <p className="text-sm font-bold text-bad" role="alert">{error}</p>}

      <button type="button" className="btn btn-primary w-full" onClick={onAdd}>
        <Icon name="cart" size={20} /> {needsConfirmation ? "Agregar y solicitar confirmación" : "Agregar al carrito"}
      </button>

      {needsConfirmation && (
        <p className="text-xs text-muted">
          Este producto requiere confirmación. Al enviar tu pedido revisamos disponibilidad y precio contigo antes de cobrar.
        </p>
      )}

      {added && (
        <div className="card flex items-center gap-3 p-3 text-sm" role="status">
          <Icon name="check" className="text-ok" />
          <span className="font-bold">Agregado al carrito</span>
          <Link href={`/${product.section}/carrito`} className="btn btn-ghost ml-auto min-h-10 px-3 text-sm">Ver carrito</Link>
        </div>
      )}
    </div>
  );
}
