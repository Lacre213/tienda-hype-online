-- La PRIMERA persona que inicia sesión en /admin queda como administradora.
-- Una vez que existe un administrador, esta función ya no otorga permisos a nadie.
-- Para agregar más administradores después:
--   update public.profiles set role = 'admin' where email = 'correo@ejemplo.com';
create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.profiles where role = 'admin') then
    return public.is_admin();
  end if;
  insert into public.profiles (id, email, role)
  values (auth.uid(), auth.jwt() ->> 'email', 'admin')
  on conflict (id) do update set role = 'admin';
  return true;
end $$;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;
