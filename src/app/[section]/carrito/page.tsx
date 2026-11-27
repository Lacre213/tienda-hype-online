import type { Metadata } from "next";
import { getSettings, settingText } from "@/lib/data";
import type { Section } from "@/lib/types";
import CartView from "@/components/shop/CartView";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default async function CartPage({ params }: { params: Promise<{ section: string }> }) {
  const section = (await params).section as Section;
  const s = await getSettings();
  const mode = settingText(s, "shipping_mode") || "por_confirmar";
  const flat = Number(settingText(s, "shipping_flat_amount")) || null;
  return <CartView section={section} shippingMode={mode} shippingFlat={flat} />;
}
