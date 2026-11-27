import type { Metadata } from "next";
import type { Section } from "@/lib/types";
import MyOrders from "@/components/shop/MyOrders";

export const metadata: Metadata = { title: "Mis pedidos", robots: { index: false } };

export default async function MyOrdersPage({ params }: { params: Promise<{ section: string }> }) {
  const section = (await params).section as Section;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6">
      <h1 className="font-display text-4xl sm:text-5xl">Mis pedidos</h1>
      <p className="mt-2 text-muted">Consulta tus solicitudes por fotografía, propuestas y pedidos.</p>
      <MyOrders section={section} />
    </div>
  );
}
