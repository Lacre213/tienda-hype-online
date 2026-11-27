import type { Metadata } from "next";
import { supabasePublic } from "@/lib/supabase/server";
import { getCategories, getSizeSystems } from "@/lib/data";
import type { Color, Section, Size } from "@/lib/types";
import PhotoRequestForm from "@/components/shop/PhotoRequestForm";

export const metadata: Metadata = {
  title: "Buscar por fotografía",
  description: "¿No encuentras lo que buscas? Envíanos una fotografía y nosotros lo buscamos por ti.",
};

export default async function PhotoSearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ categoria?: string; marca?: string; modelo?: string }>;
}) {
  const section = (await params).section as Section;
  const sp = await searchParams;
  const sb = supabasePublic();
  const [categories, systems, sizesRes, colorsRes] = await Promise.all([
    getCategories(),
    getSizeSystems(),
    sb.from("sizes").select("*").order("sort"),
    sb.from("colors").select("*").order("sort"),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6">
      <h1 className="font-display text-4xl leading-none sm:text-6xl">¿No encuentras lo que buscas?</h1>
      <p className="mt-3 text-lg text-muted">Envíanos una fotografía y nosotros lo buscamos por ti.</p>
      <ol className="mt-6 grid gap-2 text-sm text-muted sm:grid-cols-3">
        <li className="card p-3"><b className="text-fg">1.</b> Envía fotos y tus datos.</li>
        <li className="card p-3"><b className="text-fg">2.</b> Lo buscamos con nuestros proveedores.</li>
        <li className="card p-3"><b className="text-fg">3.</b> Te mandamos opciones. Tú decides.</li>
      </ol>
      <p className="mt-3 text-sm text-muted">Enviar una solicitud no tiene costo ni te compromete a comprar.</p>

      <PhotoRequestForm
        section={section}
        categories={categories}
        systems={systems}
        sizes={(sizesRes.data as Size[]) ?? []}
        colors={(colorsRes.data as Color[]) ?? []}
        initial={{ categoria: sp.categoria, marca: sp.marca, modelo: sp.modelo }}
      />
    </div>
  );
}
