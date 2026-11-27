"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart, saveToken } from "./cart";
import Icon from "@/components/ui/Icon";
import EmptyState from "./EmptyState";
import { AVAILABILITY_LABEL } from "@/lib/constants";
import { friendlyError, money } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Section } from "@/lib/types";

export default function CartView({ section, shippingMode, shippingFlat }: { section: Section; shippingMode: string; shippingFlat: number | null }) {
  const { items, ready, update, remove, clear } = useCart();
  const router = useRouter();
  const [step, setStep] = useState<"cart" | "datos">("cart");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ready) return <div className="mx-auto max-w-3xl px-4 pt-10"><div className="skeleton h-40 rounded-card" /></div>;
  if (!items.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-10">
        <EmptyState icon="cart" title="Tu carrito está vacío" text="Explora el catálogo o envíanos una foto de lo que buscas." action={{ href: `/${section}/catalogo`, label: "Ver catálogo" }} />
      </div>
    );
  }

  const needsConfirmation = items.some((i) => i.availability !== "confirmada" || i.price === null);
  const allPriced = items.every((i) => i.price !== null);
  const subtotal = allPriced ? items.reduce((a, i) => a + (i.price ?? 0) * i.quantity, 0) : null;
  const shipping = shippingMode === "incluido" ? 0 : shippingMode === "fijo" ? shippingFlat : null;
  const total = subtotal !== null && shipping !== null ? subtotal + shipping : null;
  const needsShippingQuote = shipping === null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!fd.get("consent")) return setError("Debes aceptar el aviso de privacidad para continuar.");
    setSending(true);
    setError(null);
    const { data, error } = await supabaseBrowser().rpc("create_order", {
      p: {
        section,
        name: fd.get("name"),
        whatsapp: `${fd.get("cc") ?? ""}${String(fd.get("whatsapp") ?? "").replace(/\s+/g, "")}`,
        email: fd.get("email"),
        address: fd.get("address"),
        notes: fd.get("notes"),
        consent: true,
        website: fd.get("website"),
        items: items.map((i) => ({ product_id: i.product_id, size: i.size, color: i.color, quantity: i.quantity })),
      },
    });
    setSending(false);
    if (error) return setError(friendlyError(error));
    saveToken("orders", data.token);
    clear();
    router.push(`/${section}/pedido/${data.token}?nuevo=1`);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6">
      <h1 className="font-display text-4xl sm:text-5xl">{step === "cart" ? "Carrito" : "Tus datos"}</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          {step === "cart" ? (
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.key} className="flex gap-4 py-4">
                  <Link href={`/${i.section}/producto/${i.slug}`} className="h-24 w-20 shrink-0 overflow-hidden rounded-ui bg-surface-2">
                    {i.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    {i.brand && <p className="text-xs font-bold uppercase tracking-wider text-muted">{i.brand}</p>}
                    <p className="font-semibold leading-snug">{i.name}</p>
                    <p className={`text-xs font-bold ${i.availability === "confirmada" ? "text-ok" : "text-warn"}`}>{AVAILABILITY_LABEL[i.availability]}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {i.sizes.length > 0 && (
                        <select className="field min-h-10 w-auto py-1 text-sm" value={i.size ?? ""} onChange={(e) => update(i.key, { size: e.target.value })} aria-label="Talla">
                          {i.sizes.map((s) => <option key={s} value={s}>Talla {s}</option>)}
                        </select>
                      )}
                      {i.colors.length > 0 && (
                        <select className="field min-h-10 w-auto py-1 text-sm" value={i.color ?? ""} onChange={(e) => update(i.key, { color: e.target.value })} aria-label="Color">
                          {i.colors.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex items-center rounded-ui border border-line">
                        <button type="button" className="flex h-10 w-10 items-center justify-center" onClick={() => update(i.key, { quantity: i.quantity - 1 })} aria-label="Menos"><Icon name="minus" size={16} /></button>
                        <span className="w-6 text-center text-sm font-bold">{i.quantity}</span>
                        <button type="button" className="flex h-10 w-10 items-center justify-center" onClick={() => update(i.key, { quantity: i.quantity + 1 })} aria-label="Más"><Icon name="plus" size={16} /></button>
                      </div>
                      <button type="button" className="flex h-10 items-center gap-1 text-sm text-muted hover:text-bad" onClick={() => remove(i.key)}>
                        <Icon name="trash" size={16} /> Eliminar
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 font-bold">{i.price !== null ? money(i.price * i.quantity) : <span className="text-sm text-muted">Por confirmar</span>}</p>
                </li>
              ))}
            </ul>
          ) : (
            <form id="checkout" onSubmit={submit} className="space-y-4" noValidate>
              <div>
                <label className="label" htmlFor="name">Nombre completo *</label>
                <input id="name" name="name" required autoComplete="name" className="field" maxLength={120} />
              </div>
              <div>
                <label className="label" htmlFor="whatsapp">WhatsApp *</label>
                <div className="flex gap-2">
                  <select name="cc" className="field w-28 shrink-0" defaultValue="+52" aria-label="Código de país">
                    <option value="+52">🇲🇽 +52</option>
                    <option value="+1">🇺🇸 +1</option>
                    <option value="">Otro</option>
                  </select>
                  <input id="whatsapp" name="whatsapp" required inputMode="tel" autoComplete="tel-national" className="field" maxLength={20} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="email">Correo electrónico *</label>
                <input id="email" name="email" type="email" required autoComplete="email" className="field" maxLength={160} />
              </div>
              <div>
                <label className="label" htmlFor="address">Dirección de entrega</label>
                <textarea id="address" name="address" autoComplete="street-address" className="field" maxLength={600} placeholder="Calle, número, colonia, ciudad, estado y código postal" />
              </div>
              <div>
                <label className="label" htmlFor="notes">Notas <span className="font-normal text-muted">(opcional)</span></label>
                <textarea id="notes" name="notes" className="field" maxLength={1000} />
              </div>
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" name="consent" className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" />
                <span>
                  Acepto el <Link href={`/${section}/info/privacidad`} target="_blank" className="font-bold underline">aviso de privacidad</Link> y los{" "}
                  <Link href={`/${section}/info/terminos`} target="_blank" className="font-bold underline">términos y condiciones</Link>.
                </span>
              </label>
              {error && <p className="rounded-ui border border-bad p-3 text-sm font-bold text-bad" role="alert">{error}</p>}
            </form>
          )}
        </div>

        <aside className="card h-fit space-y-3 p-5 lg:sticky lg:top-24">
          <div className="flex justify-between text-sm"><span className="text-muted">Subtotal</span><b>{subtotal !== null ? money(subtotal) : "Por confirmar"}</b></div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Envío</span>
            <b>{shipping === 0 ? "Incluido" : shipping !== null ? money(shipping) : "Por calcular"}</b>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-lg"><span className="font-bold">Total</span><b>{total !== null ? money(total) : "Por confirmar"}</b></div>

          {(needsConfirmation || needsShippingQuote) && (
            <p className="rounded-ui bg-surface-2 p-3 text-xs text-muted">
              {needsConfirmation
                ? "Algunos productos requieren confirmación de disponibilidad. Enviaremos tu solicitud de compra, confirmaremos todo contigo y después podrás pagar."
                : "El costo de envío se calcula después. Te lo confirmaremos antes de cobrar."}
            </p>
          )}

          {step === "cart" ? (
            <button type="button" className="btn btn-primary w-full" onClick={() => setStep("datos")}>Continuar</button>
          ) : (
            <>
              <button type="submit" form="checkout" className="btn btn-primary w-full" disabled={sending}>
                {sending ? "Enviando…" : needsConfirmation || needsShippingQuote ? "Enviar solicitud de compra" : "Continuar al pago"}
              </button>
              <button type="button" className="btn btn-ghost w-full" onClick={() => setStep("cart")}>Volver al carrito</button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
