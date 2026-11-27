import { NextResponse } from "next/server";
import { supabasePublic, supabaseService } from "@/lib/supabase/server";

/**
 * Crea una preferencia de pago de Mercado Pago para un pedido que está
 * "Pendiente de pago". El monto se toma de la base de datos, nunca del navegador.
 * Si los pagos no están activados o faltan credenciales, no hace nada.
 */
export async function POST(req: Request) {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!accessToken || !site) {
    return NextResponse.json({ error: "Los pagos en línea todavía no están activados." }, { status: 503 });
  }

  let token = "";
  try {
    token = String((await req.json()).token ?? "");
  } catch {
    /* cuerpo inválido */
  }
  if (!/^[0-9a-f-]{36}$/i.test(token)) {
    return NextResponse.json({ error: "Pedido no válido." }, { status: 400 });
  }

  const pub = supabasePublic();
  const [{ data: order }, { data: setting }] = await Promise.all([
    pub.rpc("get_order", { p_token: token }),
    pub.from("settings").select("value").eq("key", "payments_enabled").maybeSingle(),
  ]);
  if (setting?.value !== true) {
    return NextResponse.json({ error: "Los pagos en línea todavía no están activados." }, { status: 503 });
  }
  if (!order) return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  if (order.status !== "pendiente_pago" || !order.total || Number(order.total) <= 0) {
    return NextResponse.json({ error: "Este pedido no está listo para pagarse." }, { status: 409 });
  }

  const orderUrl = `${site}/${order.section}/pedido/${token}`;
  const preference = {
    items: [
      {
        id: order.code,
        title: `Pedido ${order.code} · HYPE`,
        quantity: 1,
        currency_id: "MXN",
        unit_price: Number(order.total),
      },
    ],
    external_reference: order.code,
    notification_url: `${site}/api/webhooks/mercadopago`,
    back_urls: {
      success: `${orderUrl}?pago=ok`,
      pending: `${orderUrl}?pago=pendiente`,
      failure: `${orderUrl}?pago=error`,
    },
    auto_return: site.startsWith("https://") ? "approved" : undefined,
    statement_descriptor: "HYPE",
  };

  const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": `${order.code}-${Date.now()}`,
    },
    body: JSON.stringify(preference),
  });
  const json = await res.json();
  if (!res.ok || !json.init_point) {
    console.error("Mercado Pago preference error", res.status, json?.message);
    return NextResponse.json({ error: "No se pudo iniciar el pago. Intenta más tarde." }, { status: 502 });
  }

  // Registrar la preferencia (requiere la llave secreta del servidor)
  const svc = supabaseService();
  if (svc) {
    const { data: o } = await svc.from("orders").select("id").eq("code", order.code).maybeSingle();
    if (o) await svc.from("payments").insert({ order_id: o.id, preference_id: json.id, status: "creada", amount: order.total });
  }

  return NextResponse.json({ url: json.init_point });
}
