-- Las funciones de trigger no deben poder llamarse desde la API.
-- Nota: las funciones RPC de 0003 son públicas A PROPÓSITO (son la API segura
-- de la tienda) y validan todo en su interior; el asesor de Supabase las marca
-- como advertencia informativa.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
