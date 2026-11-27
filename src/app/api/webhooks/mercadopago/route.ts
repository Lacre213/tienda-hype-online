import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseService } from "@/lib/supabase/server";

/**
 * Webhook de Mercado Pago.
 * 1) Verifica la firma (x-signature) con la clave secreta del webhook.
 * 2) Consulta el pago directamente a la API de Mercado Pago (no confía en el aviso).
 * 3) Solo marca el pedido como "Pagado" si el pago está aprobado y el monto coincide.
 */
export async function POST(req: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  const svc = supabaseService();
  if (!secret || !accessToken || !svc) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const url = new URL(req.url);
  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await req.json();
  } catch {
    /* algunos avisos no traen cuerpo */
  }
  const type = url.searchParams.get("type") ?? body.type ?? "";
  const rawId = url.searchParams.get("data.id") ?? String(body.data?.id ?? "");
  if (type !== "payment" || !rawId) return NextResponse.json({ ignored: true });

  // --- Verificación de firma ---
  const signature = req.headers.get("x-signature") ?? "";
  const requestId = req.headers.get("x-request-id") ?? "";
  const parts = Object.fromEntries(
    signature.split(",").map((p) => {
      const [k, v] = p.split("=");
      return [k?.trim(), v?.trim()];
    }),
  );
  const dataId = /^[a-z0-9]+$/i.test(rawId) ? rawId.toLowerCase() : rawId;
  const manifest = `id:${dataId};request-id:${requestId};ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const given = parts.v1 ?? "";
  const valid =
    given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!valid) return NextResponse.json({ error: "invalid_signature" }, { status: 401 });

  // --- Consultar el pago real ---
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(rawId)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "payment_lookup_failed" }, { status: 502 });
  const p = await res.json();

  const { data: order } = await svc
    .from("orders")
    .select("id,code,status,total,currency")
    .eq("code", p.external_reference)
    .maybeSingle();
  if (!order) return NextResponse.json({ ignored: "order_not_found" });

  await svc.from("payments").upsert(
    {
      order_id: order.id,
      provider: "mercadopago",
      payment_id: String(p.id),
      status: p.status,
      status_detail: p.status_detail,
      amount: p.transaction_amount,
      method: p.payment_type_id ?? p.payment_method_id,
      raw: {
        id: p.id, status: p.status, status_detail: p.status_detail, currency_id: p.currency_id,
        transaction_amount: p.transaction_amount, installments: p.installments,
        payment_method_id: p.payment_method_id, payment_type_id: p.payment_type_id,
        date_approved: p.date_approved, live_mode: p.live_mode,
      },
    },
    { onConflict: "payment_id" },
  );

  const amountOk = order.total !== null && Number(p.transaction_amount) + 0.009 >= Number(order.total);
  if (p.status === "approved" && p.currency_id === "MXN" && amountOk && ["pendiente_pago", "en_revision"].includes(order.status)) {
    await svc.from("orders").update({ status: "pagado" }).eq("id", order.id);
    await svc.from("status_history").insert({
      entity_type: "order",
      entity_id: order.id,
      status: "pagado",
      note_public: "Pago confirmado por Mercado Pago. ¡Gracias!",
    });
  } else if (p.status === "approved" && !amountOk) {
    await svc.from("internal_notes").insert({
      entity_type: "order",
      entity_id: order.id,
      note: `Pago aprobado ${p.id} por ${p.transaction_amount} ${p.currency_id}, que NO coincide con el total del pedido. Revisar manualmente.`,
    });
  }

  return NextResponse.json({ ok: true });
}
