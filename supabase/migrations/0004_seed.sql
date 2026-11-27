-- =====================================================================
-- HYPE · Datos iniciales de configuración (NO incluye productos,
-- referencias, ventas, precios ni textos legales inventados).
-- =====================================================================

insert into public.size_systems (code, name, kind, sort) values
  ('MX', 'México (MX)', 'calzado', 1),
  ('US', 'Estados Unidos (US)', 'calzado', 2),
  ('UK', 'Reino Unido (UK)', 'calzado', 3),
  ('EU', 'Europa (EU)', 'calzado', 4),
  ('ROPA', 'Ropa (XS–XXL)', 'ropa', 5),
  ('UNICA', 'Talla única', 'otro', 6)
on conflict (code) do nothing;

-- Tallas de ropa
insert into public.sizes (system_id, label, sort)
select s.id, t.label, t.sort
from public.size_systems s
cross join (values ('XS',1),('S',2),('M',3),('L',4),('XL',5),('XXL',6)) as t(label, sort)
where s.code = 'ROPA'
on conflict do nothing;

insert into public.sizes (system_id, label, sort)
select s.id, 'Única', 1 from public.size_systems s where s.code = 'UNICA'
on conflict do nothing;

-- Tallas de calzado (solo las etiquetas; las equivalencias se configuran aparte)
insert into public.sizes (system_id, label, sort)
select s.id, v.label, v.ord
from public.size_systems s
cross join lateral (
  select trim_scale(x)::text as label, (x * 10)::int as ord
  from generate_series(
    case s.code when 'MX' then 22.0::numeric when 'US' then 4.0::numeric when 'UK' then 3.0::numeric end,
    case s.code when 'MX' then 31.0::numeric when 'US' then 14.0::numeric when 'UK' then 13.0::numeric end,
    0.5::numeric) as x
) v
where s.code in ('MX', 'US', 'UK')
on conflict do nothing;

insert into public.sizes (system_id, label, sort)
select s.id, x::text, x from public.size_systems s cross join generate_series(35, 48) as x
where s.code = 'EU'
on conflict do nothing;

-- Categorías iniciales (se pueden agregar más desde administración)
insert into public.categories (slug, name, sort, default_size_system_id) values
  ('sneakers', 'Sneakers', 1, (select id from public.size_systems where code = 'MX')),
  ('ropa', 'Ropa', 2, (select id from public.size_systems where code = 'ROPA')),
  ('accesorios', 'Accesorios', 3, (select id from public.size_systems where code = 'UNICA'))
on conflict (slug) do nothing;

-- Colores básicos (editables)
insert into public.colors (name, hex, sort) values
  ('Negro', '#000000', 1), ('Blanco', '#FFFFFF', 2), ('Gris', '#8A8A8A', 3),
  ('Rosa', '#F7B7D2', 4), ('Rojo', '#C62828', 5), ('Azul', '#1E4FA3', 6),
  ('Verde', '#2E7D32', 7), ('Beige', '#D8C8A8', 8), ('Café', '#6D4C41', 9),
  ('Morado', '#7E57C2', 10), ('Amarillo', '#F4C430', 11), ('Naranja', '#EF6C00', 12),
  ('Plata', '#C7CBD1', 13), ('Dorado', '#C9A227', 14), ('Multicolor', null, 15)
on conflict (name) do nothing;

-- Configuración (valores vacíos o desactivados hasta que el administrador los defina)
insert into public.settings (key, value, is_public) values
  ('store_name', '"HYPE"', true),
  ('whatsapp_number', '""', true),
  ('contact_email', '""', true),
  ('business_hours', '""', true),
  ('bot_enabled', 'false', true),
  ('chat_welcome', '"Hola, ¿en qué te podemos ayudar?"', true),
  ('bot_handoff_message', '"Gracias por escribirnos. Una persona del equipo te responderá lo antes posible."', true),
  ('payments_enabled', 'false', true),
  ('shipping_mode', '"por_confirmar"', true),
  ('shipping_flat_amount', '""', true),
  ('purchase_conditions', '""', true),
  ('home_men_image', '""', true),
  ('home_women_image', '""', true),
  ('section_men_tagline', '""', true),
  ('section_women_tagline', '""', true)
on conflict (key) do nothing;

-- Páginas de políticas: vacías y sin publicar hasta que el administrador escriba su contenido.
insert into public.info_pages (slug, title, sort) values
  ('privacidad', 'Aviso de privacidad', 1),
  ('terminos', 'Términos y condiciones', 2),
  ('envios', 'Envíos', 3),
  ('cambios', 'Cambios', 4),
  ('devoluciones', 'Devoluciones', 5),
  ('cancelaciones', 'Cancelaciones', 6),
  ('pagos', 'Métodos de pago', 7),
  ('como-comprar', 'Cómo comprar', 8),
  ('bajo-pedido', 'Cómo funciona la compra bajo pedido', 9)
on conflict (slug) do nothing;
