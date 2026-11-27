-- Permisos de tabla explícitos (este proyecto no los concede automáticamente).
-- RLS sigue decidiendo QUÉ filas puede ver o modificar cada rol:
--   anon          -> solo lectura de catálogo/referencias publicadas y configuración pública
--   authenticated -> todo pasa por las políticas RLS (solo el admin puede escribir)
grant usage on schema public to anon, authenticated;
grant select on public.size_systems, public.sizes, public.size_equivalences, public.colors, public.categories,
  public.products, public.product_images, public.sold_references, public.reference_images,
  public.faq_entries, public.settings, public.info_pages to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
