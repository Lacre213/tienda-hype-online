-- 0010: seis categorías (Sneakers, Playeras, Sudaderas, Pantalones, Gorras, Accesorios)
-- y texto editable "Cómo funciona el bajo pedido" para el inicio de la tienda.
-- "Ropa" no se borra: solo se desactiva (no tenía productos).

insert into public.categories (slug, name, default_size_system_id, sort, active)
select v.slug, v.name, (select id from public.size_systems where code = v.sys), v.sort, true
from (values
  ('playeras',   'Playeras',   'ROPA',  2),
  ('sudaderas',  'Sudaderas',  'ROPA',  3),
  ('pantalones', 'Pantalones', 'ROPA',  4),
  ('gorras',     'Gorras',     'UNICA', 5)
) as v(slug, name, sys, sort)
on conflict (slug) do nothing;

update public.categories set sort = 1 where slug = 'sneakers';
update public.categories set sort = 6 where slug = 'accesorios';
update public.categories set active = false, sort = 99 where slug = 'ropa';

insert into public.settings (key, value, is_public)
values ('home_how_it_works', '""'::jsonb, true)
on conflict (key) do nothing;
