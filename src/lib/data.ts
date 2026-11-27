import "server-only";
import { cache } from "react";
import { supabasePublic } from "./supabase/server";
import type { Category, Product, Section, SizeSystem, SoldReference } from "./types";

export type PublicSettings = Record<string, unknown>;

export const getSettings = cache(async (): Promise<PublicSettings> => {
  const { data } = await supabasePublic().from("settings").select("key,value").eq("is_public", true);
  const out: PublicSettings = {};
  (data ?? []).forEach((r: { key: string; value: unknown }) => (out[r.key] = r.value));
  return out;
});

export function settingText(s: PublicSettings, key: string): string {
  const v = s[key];
  return typeof v === "string" ? v : "";
}

export const getCategories = cache(async (): Promise<Category[]> => {
  const { data } = await supabasePublic().from("categories").select("*").eq("active", true).order("sort");
  return (data as Category[]) ?? [];
});

export const getSizeSystems = cache(async (): Promise<SizeSystem[]> => {
  const { data } = await supabasePublic().from("size_systems").select("*").order("sort");
  return (data as SizeSystem[]) ?? [];
});

const PRODUCT_FIELDS =
  "id,section,category_id,slug,name,brand,model,description,price,currency,size_system_id,sizes,colors,measurements,availability,lead_time,status,featured,sort,created_at,updated_at,product_images(id,path,thumb_path,width,height,sort)";

function sortImages<T extends { product_images?: { sort: number }[]; reference_images?: { sort: number }[] }>(rows: T[]) {
  rows.forEach((r) => {
    r.product_images?.sort((a, b) => a.sort - b.sort);
    r.reference_images?.sort((a, b) => a.sort - b.sort);
  });
  return rows;
}

export async function getProducts(opts: {
  section: Section;
  categoryId?: string;
  featuredOnly?: boolean;
  limit?: number;
  q?: string;
}): Promise<Product[]> {
  let q = supabasePublic()
    .from("products")
    .select(PRODUCT_FIELDS)
    .eq("section", opts.section)
    .eq("status", "publicado")
    .order("featured", { ascending: false })
    .order("sort")
    .order("created_at", { ascending: false });
  if (opts.categoryId) q = q.eq("category_id", opts.categoryId);
  if (opts.featuredOnly) q = q.eq("featured", true);
  if (opts.q) {
    const term = opts.q.replace(/[%,()]/g, " ").trim();
    if (term) q = q.or(`name.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%`);
  }
  if (opts.limit) q = q.limit(opts.limit);
  const { data } = await q;
  return sortImages((data as unknown as Product[]) ?? []);
}

export async function getProductBySlug(section: Section, slug: string): Promise<Product | null> {
  const { data } = await supabasePublic()
    .from("products")
    .select(PRODUCT_FIELDS)
    .eq("section", section)
    .eq("slug", slug)
    .eq("status", "publicado")
    .maybeSingle();
  if (!data) return null;
  return sortImages([data as unknown as Product])[0];
}

const REF_FIELDS =
  "id,section,category_id,name,brand,model,description,sold_on,status,featured,sort,created_at,reference_images(id,path,thumb_path,width,height,sort)";

export async function getReferences(section: Section, limit?: number, categoryId?: string): Promise<SoldReference[]> {
  let q = supabasePublic()
    .from("sold_references")
    .select(REF_FIELDS)
    .eq("section", section)
    .eq("status", "publicado")
    .order("featured", { ascending: false })
    .order("sort")
    .order("created_at", { ascending: false });
  if (categoryId) q = q.eq("category_id", categoryId);
  if (limit) q = q.limit(limit);
  const { data } = await q;
  return sortImages((data as unknown as SoldReference[]) ?? []);
}

export async function getReference(section: Section, id: string): Promise<SoldReference | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabasePublic()
    .from("sold_references")
    .select(REF_FIELDS)
    .eq("section", section)
    .eq("id", id)
    .eq("status", "publicado")
    .maybeSingle();
  if (!data) return null;
  return sortImages([data as unknown as SoldReference])[0];
}

export async function getInfoPage(slug: string) {
  const { data } = await supabasePublic()
    .from("info_pages")
    .select("slug,title,content,updated_at")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  return data as { slug: string; title: string; content: string; updated_at: string } | null;
}

export async function getPublishedInfoPages() {
  const { data } = await supabasePublic()
    .from("info_pages")
    .select("slug,title")
    .eq("published", true)
    .order("sort");
  return (data as { slug: string; title: string }[]) ?? [];
}
