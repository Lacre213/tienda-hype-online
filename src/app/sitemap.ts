import type { MetadataRoute } from "next";
import { supabasePublic } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const sb = supabasePublic();
  const [{ data: products }, { data: cats }, { data: refs }] = await Promise.all([
    sb.from("products").select("section,slug,updated_at").eq("status", "publicado"),
    sb.from("categories").select("slug").eq("active", true),
    sb.from("sold_references").select("section,id,updated_at").eq("status", "publicado"),
  ]);
  const out: MetadataRoute.Sitemap = [{ url: `${site}/`, changeFrequency: "monthly", priority: 1 }];
  for (const s of ["men", "women"]) {
    out.push({ url: `${site}/${s}`, changeFrequency: "daily", priority: 0.9 });
    out.push({ url: `${site}/${s}/catalogo`, changeFrequency: "daily", priority: 0.8 });
    out.push({ url: `${site}/${s}/referencias`, changeFrequency: "weekly", priority: 0.6 });
    out.push({ url: `${site}/${s}/buscar-por-foto`, changeFrequency: "monthly", priority: 0.7 });
    (cats ?? []).forEach((c) => out.push({ url: `${site}/${s}/catalogo/${c.slug}`, changeFrequency: "daily", priority: 0.7 }));
  }
  (products ?? []).forEach((p) =>
    out.push({ url: `${site}/${p.section}/producto/${p.slug}`, lastModified: p.updated_at, priority: 0.7 }),
  );
  (refs ?? []).forEach((r) =>
    out.push({ url: `${site}/${r.section}/referencias/${r.id}`, lastModified: r.updated_at, priority: 0.4 }),
  );
  return out;
}
