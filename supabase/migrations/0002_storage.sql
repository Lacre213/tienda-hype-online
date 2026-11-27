-- =====================================================================
-- HYPE · Almacenamiento de fotografías (Supabase Storage)
--   catalogo     (público)  fotos de productos del catálogo
--   referencias  (público)  fotos de productos vendidos anteriormente
--   propuestas   (público)  fotos de alternativas y fotos enviadas por chat
--                           (rutas aleatorias, no listables)
--   solicitudes  (PRIVADO)  fotos que envían los clientes
--   interno      (PRIVADO)  archivos internos del administrador
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('catalogo',    'catalogo',    true,  10485760, array['image/jpeg','image/png','image/webp','image/avif']),
  ('referencias', 'referencias', true,  10485760, array['image/jpeg','image/png','image/webp','image/avif']),
  ('propuestas',  'propuestas',  true,  10485760, array['image/jpeg','image/png','image/webp','image/avif']),
  ('solicitudes', 'solicitudes', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif']),
  ('interno',     'interno',     false, 26214400, null)
on conflict (id) do nothing;

-- Administrador: control total en todos los buckets de la tienda.
create policy "admin todo storage" on storage.objects for all to authenticated
  using (bucket_id in ('catalogo','referencias','propuestas','solicitudes','interno') and public.is_admin())
  with check (bucket_id in ('catalogo','referencias','propuestas','solicitudes','interno') and public.is_admin());

-- Clientes (con o sin sesión): solo pueden SUBIR fotos de solicitudes dentro de "pendientes/".
-- No pueden ver, listar, reemplazar ni borrar fotos.
create policy "clientes suben fotos de solicitud" on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'solicitudes'
    and (storage.foldername(name))[1] = 'pendientes'
  );
