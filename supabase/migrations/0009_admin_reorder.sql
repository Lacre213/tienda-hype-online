-- Reordenar publicaciones, referencias, categorías, etc. (arrastrar y soltar)
create or replace function public.admin_reorder(p_table text, p_ids uuid[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'no_autorizado'; end if;
  if p_table not in ('products', 'sold_references', 'categories', 'alternatives', 'faq_entries', 'colors', 'sizes') then
    raise exception 'tabla_invalida';
  end if;
  execute format(
    'update public.%I t set sort = x.ord from unnest($1) with ordinality as x(id, ord) where t.id = x.id', p_table)
  using p_ids;
end $$;
revoke execute on function public.admin_reorder(text, uuid[]) from public, anon;
grant execute on function public.admin_reorder(text, uuid[]) to authenticated;
