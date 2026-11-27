import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabasePublic } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";
import { dateShort, money, publicImage } from "@/lib/format";
import type { FlowStatus, HistoryEntry, Section } from "@/lib/types";
import Timeline, { StatusPill } from "@/components/shop/Timeline";
import RememberToken from "@/components/shop/RememberToken";
import PayButton from "@/components/shop/PayButton";

export const metadata: Metadata = { title: "Mi pedido", robots: { index: false, follow: false } };

type Order = {
  code: string;
  token: string;
  section: Section;
  status: FlowStatus;
  requires_confirmation: boolean;
  subtotal: number | null;
  shipping: number | null;
  total: number | null;
  delivery_info: string | null;
  shipping_address: string | null;
  customer_name: string;
  created_at: string;
  items: {
    name: string; brand: string | null; model: string | null; size: string | null; size_system: string | null;
    color: string | null; quantity: number; unit_price: number | null; image_path: string | null; from_proposal: boolean;
  }[];
  payment_status: string | null;
  history: HistoryEntry[];
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string; token: string }>;
  searchParams: Promise<{ nuevo?: string; pago?: string }>;
}) {
  const { section, token } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const [{ data }, settings] = await Promise.all([
    supabasePublic().rpc("get_order", { p_token: token }),
    getSettings(),
  ]);
  const o = data as Order | null;
  if (!o) notFound();

  const paymentsEnabled = settings["payments_enabled"] === true && !!process.env.MERCADOPAGO_ACCESS_TOKEN;
  const canPay = o.status === "pendiente_pago" && o.total !== null && o.total > 0;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6">
      <RememberToken kind="orders" token={o.token} />
      {sp.nuevo && (
        <div className="card mb-6 p-4 text-sm" role="status">
          <p className="font-bold">¡Recibimos tu pedido!</p>
          <p className="mt-1 text-muted">
            {o.requires_confirmation
              ? "Vamos a confirmar disponibilidad, precio final y envío. Te avisaremos por WhatsApp o correo antes de cualquier cobro."
              : "Ya puedes realizar el pago."}{" "}
            Guarda este enlace para consultar tu pedido.
          </p>
        </div>
      )}
      {sp.pago === "ok" && o.status !== "pagado" && (
        <div className="card mb-6 p-4 text-sm" role="status">
          <p className="font-bold">Estamos verificando tu pago</p>
          <p className="mt-1 text-muted">Cuando Mercado Pago lo confirme, tu pedido cambiará a “Pagado”. Puede tardar unos minutos.</p>
        </div>
      )}

      <p className="text-sm text-muted">Pedido · {dateShort(o.created_at)}</p>
      <h1 className="font-display mt-1 text-4xl sm:text-5xl">{o.code}</h1>
      <div className="mt-3"><StatusPill status={o.status} /></div>

      <ul className="card mt-6 divide-y divide-line">
        {o.items.map((i, n) => {
          const src = publicImage(i.from_proposal ? "propuestas" : "catalogo", i.image_path);
          return (
            <li key={n} className="flex gap-4 p-4">
              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-ui bg-surface-2">
                {src && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                {i.brand && <p className="text-xs font-bold uppercase tracking-wider text-muted">{i.brand}</p>}
                <p className="font-semibold">{i.name}</p>
                <p className="text-muted">
                  {[i.size && `Talla ${i.size} ${i.size_system ?? ""}`, i.color, `Cantidad ${i.quantity}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="shrink-0 text-sm font-bold">{i.unit_price !== null ? money(i.unit_price * i.quantity) : "Por confirmar"}</p>
            </li>
          );
        })}
        <li className="space-y-1 p-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><b>{money(o.subtotal) ?? "Por confirmar"}</b></div>
          <div className="flex justify-between"><span className="text-muted">Envío</span><b>{o.shipping === 0 ? "Incluido" : money(o.shipping) ?? "Por calcular"}</b></div>
          <div className="flex justify-between pt-1 text-base"><span className="font-bold">Total</span><b>{money(o.total) ?? "Por confirmar"}</b></div>
        </li>
      </ul>

      {canPay && (
        <div className="mt-6">
          {paymentsEnabled ? (
            <PayButton token={o.token} />
          ) : (
            <div className="card p-4 text-sm">
              <p className="font-bold">Pago en línea próximamente</p>
              <p className="mt-1 text-muted">Te contactaremos para indicarte cómo completar tu pago.</p>
            </div>
          )}
        </div>
      )}

      {(o.delivery_info || o.shipping_address) && (
        <div className="card mt-6 space-y-2 p-4 text-sm">
          <p className="font-bold">Entrega</p>
          {o.shipping_address && <p className="whitespace-pre-line text-muted">{o.shipping_address}</p>}
          {o.delivery_info && <p className="whitespace-pre-line">{o.delivery_info}</p>}
        </div>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-bold">Historial</h2>
        <Timeline items={o.history} />
      </section>

      <p className="mt-10 text-sm text-muted">
        ¿Tienes dudas? <Link href={`/${section}/atencion`} className="font-bold text-fg underline underline-offset-4">Escríbenos</Link>.
      </p>
    </div>
  );
}
