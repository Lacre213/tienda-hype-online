-- 0011: foto que aparece al pasar el cursor sobre cada categoría (una para MEN y otra para WOMEN).
-- Se guarda la ruta dentro del bucket público "catalogo". Vacío = se muestra solo el nombre.
alter table public.categories add column if not exists hover_image_men text;
alter table public.categories add column if not exists hover_image_women text;
