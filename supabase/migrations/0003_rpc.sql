-- =====================================================================
-- HYPE · Funciones seguras (RPC)
-- Los clientes NO leen las tablas privadas directamente. Estas funciones
-- validan los datos en el servidor y devuelven solo lo que el cliente
-- puede ver (nunca costos, proveedores, márgenes ni notas internas).
-- El acceso a una solicitud/pedido es con un enlace privado (token UUID
-- imposible de adivinar) o con la sesión del cliente (mismo correo).
-- =====================================================================

-- Huella anónima de la conexión para limitar abusos (no guarda la IP real).
create or replace function public._client_fingerprint()
returns text language sql stable set search_path = public as $$
  select md5(coalesce(
    split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1),
    '') || 'hype');
$$;

create or replace function public._clean(t text, maxlen int default 500)
returns text language sql immutable set search_path = public as $$
  select nullif(left(trim(coalesce(t, '')), maxlen), '');
$$;

create or replace function public._setting(k text)
returns jsonb language sql stable security definer set search_path = public as $$
  select value from public.settings where key = k;
$$;

-- ---------------------------------------------------------------------
-- Solicitud por fotografía
-- ---------------------------------------------------------------------
create or replace function public.submit_request(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_section public.section_t;
  v_name text := public._clean(p ->> 'name', 120);
  v_whatsapp text := public._clean(p ->> 'whatsapp', 30);
  v_email text := lower(public._clean(p ->> 'email', 160));
  v_photos jsonb := coalesce(p -> 'photos', '[]'::jsonb);
  v_fp text := public._client_fingerprint();
  v_req public.requests;
  v_path text;
  v_i int := 0;
  v_cat uuid;
begin
  -- Trampa anti-spam: campo oculto que una persona nunca llena
  if public._clean(p ->> 'website') is not null then
    raise exception 'solicitud_rechazada';
  end if;

  begin
    v_section := (p ->> 'section')::public.section_t;
  exception when others then
    raise exception 'seccion_invalida';
  end;

  if v_name is null or length(v_name) < 2 then raise exception 'nombre_requerido'; end if;
  if v_whatsapp is null or v_whatsapp !~ '^\+?[0-9 ()-]{8,25}$' then raise exception 'whatsapp_invalido'; end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'correo_invalido'; end if;
  if coalesce((p ->> 'consent')::boolean, false) is not true then raise exception 'consentimiento_requerido'; end if;
  if jsonb_typeof(v_photos) <> 'array' or jsonb_array_length(v_photos) < 1 then raise exception 'foto_requerida'; end if;
  if jsonb_array_length(v_photos) > 8 then raise exception 'demasiadas_fotos'; end if;

  -- Límites de abuso
  if (select count(*) from public.requests
      where (customer_key = v_email or customer_whatsapp = v_whatsapp)
        and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'demasiadas_solicitudes';
  end if;
  if (select count(*) from public.requests
      where ip_hash = v_fp and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'demasiadas_solicitudes';
  end if;

  if p ->> 'category_id' is not null and p ->> 'category_id' <> '' then
    select id into v_cat from public.categories where id = (p ->> 'category_id')::uuid and active;
  end if;

  insert into public.requests (
    section, category_id, brand, model, description, size_system, size, color, notes,
    customer_name, customer_whatsapp, customer_email, privacy_consent_at, user_id, ip_hash
  ) values (
    v_section, v_cat,
    public._clean(p ->> 'brand', 80), public._clean(p ->> 'model', 120),
    public._clean(p ->> 'description', 1500), public._clean(p ->> 'size_system', 20),
    public._clean(p ->> 'size', 20), public._clean(p ->> 'color', 60),
    public._clean(p ->> 'notes', 1500),
    v_name, v_whatsapp, v_email, now(), auth.uid(), v_fp
  ) returning * into v_req;

  for v_path in select jsonb_array_elements_text(v_photos) loop
    if v_path !~ '^pendientes/[A-Za-z0-9/_.-]+$'
       or not exists (select 1 from storage.objects where bucket_id = 'solicitudes' and name = v_path)
       or exists (select 1 from public.request_images where path = v_path) then
      raise exception 'foto_invalida';
    end if;
    insert into public.request_images (request_id, path, sort) values (v_req.id, v_path, v_i);
    v_i := v_i + 1;
  end loop;

  insert into public.status_history (entity_type, entity_id, status, note_public)
  values ('request', v_req.id, 'nueva_solicitud', 'Recibimos tu solicitud.');

  return jsonb_build_object('code', v_req.code, 'token', v_req.public_token, 'section', v_req.section);
end $$;

-- Ver una solicitud (y su propuesta, si ya fue enviada) con el enlace privado
create or replace function public.get_request(p_token uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  r public.requests;
begin
  select * into r from public.requests where public_token = p_token;
  if not found then return null; end if;

  return jsonb_build_object(
    'code', r.code,
    'token', r.public_token,
    'section', r.section,
    'status', r.status,
    'created_at', r.created_at,
    'category', (select name from public.categories where id = r.category_id),
    'brand', r.brand, 'model', r.model, 'description', r.description,
    'size_system', r.size_system, 'size', r.size, 'color', r.color,
    'customer_name', split_part(r.customer_name, ' ', 1),
    'customer_response', r.customer_response,
    'proposal_sent_at', r.proposal_sent_at,
    'alternatives', case when r.proposal_sent_at is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'name', a.name, 'brand', a.brand, 'model', a.model,
        'description', a.description, 'size', a.size, 'size_system', a.size_system,
        'color', a.color, 'final_price', a.final_price,
        'availability_confirmed', a.availability_confirmed, 'lead_time', a.lead_time,
        'observations', a.observations, 'customer_choice', a.customer_choice,
        'quote_expires_at', a.quote_expires_at,
        'images', coalesce((select jsonb_agg(jsonb_build_object('path', i.path, 'thumb', i.thumb_path) order by i.sort)
                            from public.alternative_images i where i.alternative_id = a.id), '[]'::jsonb)
      ) order by a.sort)
      from public.alternatives a where a.request_id = r.id and a.visible), '[]'::jsonb) end,
    'order_token', (select o.public_token from public.orders o where o.request_id = r.id order by o.created_at desc limit 1),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('status', h.status, 'note', h.note_public, 'at', h.created_at) order by h.created_at)
      from public.status_history h where h.entity_type = 'request' and h.entity_id = r.id), '[]'::jsonb)
  );
end $$;

-- Respuesta del cliente a la propuesta
create or replace function public.respond_proposal(p_token uuid, p_alternative uuid, p_action text, p_message text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.requests;
  v_msg text := public._clean(p_message, 1000);
  v_note text;
begin
  select * into r from public.requests where public_token = p_token for update;
  if not found or r.proposal_sent_at is null then raise exception 'propuesta_no_disponible'; end if;
  if p_action not in ('interesado', 'mas_info', 'ninguna') then raise exception 'accion_invalida'; end if;
  if r.status in ('cancelado', 'cerrado', 'pagado', 'en_preparacion', 'en_transito', 'entregado') then
    raise exception 'propuesta_cerrada';
  end if;

  if p_action in ('interesado', 'mas_info') then
    if p_alternative is null or not exists (
      select 1 from public.alternatives where id = p_alternative and request_id = r.id and visible) then
      raise exception 'alternativa_invalida';
    end if;
    update public.alternatives set customer_choice = p_action where id = p_alternative;
  end if;

  update public.requests set
    customer_response = p_action,
    customer_response_at = now(),
    customer_message = coalesce(v_msg, customer_message),
    status = case when p_action = 'interesado' then 'cliente_interesado'::public.flow_status_t else status end
  where id = r.id;

  v_note := case p_action
    when 'interesado' then 'Nos indicaste que te interesa una de las opciones. Te contactaremos para continuar.'
    when 'mas_info' then 'Pediste más información. Te responderemos pronto.'
    else 'Nos indicaste que ninguna opción te interesa. Gracias por avisarnos.' end;

  insert into public.status_history (entity_type, entity_id, status, note_public)
  values ('request', r.id,
          case when p_action = 'interesado' then 'cliente_interesado'::public.flow_status_t else r.status end,
          v_note);

  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- Pedidos desde el carrito
-- El precio SIEMPRE se toma de la base de datos, nunca del navegador.
-- ---------------------------------------------------------------------
create or replace function public.create_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_section public.section_t;
  v_name text := public._clean(p ->> 'name', 120);
  v_whatsapp text := public._clean(p ->> 'whatsapp', 30);
  v_email text := lower(public._clean(p ->> 'email', 160));
  v_items jsonb := coalesce(p -> 'items', '[]'::jsonb);
  v_item jsonb;
  v_prod public.products;
  v_qty int;
  v_size text; v_color text;
  v_requires boolean := false;
  v_subtotal numeric := 0;
  v_has_null_price boolean := false;
  v_shipping numeric;
  v_mode text := coalesce(public._setting('shipping_mode') #>> '{}', 'por_confirmar');
  v_order public.orders;
  v_img text;
begin
  if public._clean(p ->> 'website') is not null then raise exception 'solicitud_rechazada'; end if;
  begin
    v_section := (p ->> 'section')::public.section_t;
  exception when others then raise exception 'seccion_invalida';
  end;
  if v_name is null or length(v_name) < 2 then raise exception 'nombre_requerido'; end if;
  if v_whatsapp is null or v_whatsapp !~ '^\+?[0-9 ()-]{8,25}$' then raise exception 'whatsapp_invalido'; end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'correo_invalido'; end if;
  if coalesce((p ->> 'consent')::boolean, false) is not true then raise exception 'consentimiento_requerido'; end if;
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) < 1 then raise exception 'carrito_vacio'; end if;
  if jsonb_array_length(v_items) > 30 then raise exception 'demasiados_productos'; end if;

  if (select count(*) from public.orders where customer_key = v_email and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.orders o where o.created_at > now() - interval '1 hour') >= 200 then
    raise exception 'demasiados_pedidos';
  end if;

  insert into public.orders (section, customer_name, customer_whatsapp, customer_email, user_id,
                             shipping_address, customer_notes, privacy_consent_at)
  values (v_section, v_name, v_whatsapp, v_email, auth.uid(),
          public._clean(p ->> 'address', 600), public._clean(p ->> 'notes', 1000), now())
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(v_items) loop
    select * into v_prod from public.products
      where id = (v_item ->> 'product_id')::uuid and status = 'publicado';
    if not found then raise exception 'producto_no_disponible'; end if;
    if v_prod.availability = 'no_disponible' then raise exception 'producto_no_disponible'; end if;

    v_qty := greatest(1, least(20, coalesce((v_item ->> 'quantity')::int, 1)));
    v_size := public._clean(v_item ->> 'size', 20);
    v_color := public._clean(v_item ->> 'color', 60);
    if cardinality(v_prod.sizes) > 0 and (v_size is null or not v_size = any (v_prod.sizes)) then
      raise exception 'talla_requerida';
    end if;
    if cardinality(v_prod.colors) > 0 and (v_color is null or not v_color = any (v_prod.colors)) then
      raise exception 'color_requerido';
    end if;

    if v_prod.availability <> 'confirmada' then v_requires := true; end if;
    if v_prod.price is null then v_has_null_price := true; v_requires := true;
    else v_subtotal := v_subtotal + v_prod.price * v_qty; end if;

    select coalesce(thumb_path, path) into v_img from public.product_images
      where product_id = v_prod.id order by sort limit 1;

    insert into public.order_items (order_id, product_id, name, brand, model, size, size_system,
                                    color, quantity, unit_price, availability, image_path)
    values (v_order.id, v_prod.id, v_prod.name, v_prod.brand, v_prod.model, v_size,
            (select code from public.size_systems where id = v_prod.size_system_id),
            v_color, v_qty, v_prod.price, v_prod.availability, v_img);
  end loop;

  -- Envío según la configuración del administrador (no se inventan montos)
  if v_mode = 'incluido' then v_shipping := 0;
  elsif v_mode = 'fijo' then v_shipping := nullif(public._setting('shipping_flat_amount') #>> '{}', '')::numeric;
  else v_shipping := null;
  end if;
  if v_shipping is null then v_requires := true; end if;

  update public.orders set
    requires_confirmation = v_requires,
    subtotal = case when v_has_null_price then null else v_subtotal end,
    shipping = v_shipping,
    total = case when v_has_null_price or v_shipping is null then null else v_subtotal + v_shipping end,
    status = case when v_requires then 'en_revision'::public.flow_status_t else 'pendiente_pago'::public.flow_status_t end
  where id = v_order.id
  returning * into v_order;

  insert into public.status_history (entity_type, entity_id, status, note_public)
  values ('order', v_order.id, v_order.status,
          case when v_requires
            then 'Recibimos tu solicitud de compra. Vamos a confirmar disponibilidad, precio y envío antes de cobrarte.'
            else 'Pedido creado. Ya puedes realizar el pago.' end);

  return jsonb_build_object('code', v_order.code, 'token', v_order.public_token, 'status', v_order.status);
end $$;

create or replace function public.get_order(p_token uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where public_token = p_token;
  if not found then return null; end if;
  return jsonb_build_object(
    'code', o.code, 'token', o.public_token, 'section', o.section, 'status', o.status,
    'requires_confirmation', o.requires_confirmation,
    'subtotal', o.subtotal, 'shipping', o.shipping, 'total', o.total, 'currency', o.currency,
    'delivery_info', o.delivery_info, 'shipping_address', o.shipping_address,
    'customer_name', split_part(o.customer_name, ' ', 1),
    'created_at', o.created_at, 'updated_at', o.updated_at,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'name', i.name, 'brand', i.brand, 'model', i.model, 'size', i.size, 'size_system', i.size_system,
        'color', i.color, 'quantity', i.quantity, 'unit_price', i.unit_price, 'image_path', i.image_path,
        'from_proposal', i.alternative_id is not null))
      from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'payment_status', (select status from public.payments where order_id = o.id order by updated_at desc limit 1),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('status', h.status, 'note', h.note_public, 'at', h.created_at) order by h.created_at)
      from public.status_history h where h.entity_type = 'order' and h.entity_id = o.id), '[]'::jsonb)
  );
end $$;

-- Solicitudes y pedidos del cliente con sesión iniciada (mismo correo)
create or replace function public.my_records()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'requests', coalesce((select jsonb_agg(jsonb_build_object(
        'code', code, 'token', public_token, 'status', status, 'section', section, 'created_at', created_at,
        'has_proposal', proposal_sent_at is not null) order by created_at desc)
      from public.requests where customer_key = lower(auth.jwt() ->> 'email')), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(jsonb_build_object(
        'code', code, 'token', public_token, 'status', status, 'section', section,
        'created_at', created_at, 'total', total) order by created_at desc)
      from public.orders where customer_key = lower(auth.jwt() ->> 'email')), '[]'::jsonb)
  ) end;
$$;

-- Resumen público de varios enlaces guardados en el dispositivo del cliente
create or replace function public.lookup_tokens(p_requests uuid[], p_orders uuid[])
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'requests', coalesce((select jsonb_agg(jsonb_build_object(
        'code', code, 'token', public_token, 'status', status, 'section', section, 'created_at', created_at,
        'has_proposal', proposal_sent_at is not null) order by created_at desc)
      from public.requests where public_token = any (coalesce(p_requests, '{}')) ), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(jsonb_build_object(
        'code', code, 'token', public_token, 'status', status, 'section', section,
        'created_at', created_at, 'total', total) order by created_at desc)
      from public.orders where public_token = any (coalesce(p_orders, '{}')) ), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------------
-- Atención al cliente + bot de preguntas frecuentes
-- ---------------------------------------------------------------------
create or replace function public.start_conversation(p_name text, p_contact text, p_email text, p_section text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_conv public.conversations;
  v_section public.section_t;
  v_welcome text := coalesce(public._setting('chat_welcome') #>> '{}',
    'Hola, ¿en qué te podemos ayudar?');
begin
  if public._clean(p_name, 120) is null then raise exception 'nombre_requerido'; end if;
  if public._clean(p_contact, 60) is null then raise exception 'contacto_requerido'; end if;
  begin v_section := p_section::public.section_t; exception when others then v_section := null; end;

  insert into public.conversations (section, customer_name, customer_contact, customer_email)
  values (v_section, public._clean(p_name, 120), public._clean(p_contact, 60), lower(public._clean(p_email, 160)))
  returning * into v_conv;

  insert into public.messages (conversation_id, sender, body) values (v_conv.id, 'bot', v_welcome);
  return jsonb_build_object('token', v_conv.public_token);
end $$;

create or replace function public.get_conversation(p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'needs_human', c.needs_human,
    'status', c.status,
    'messages', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'sender', m.sender, 'body', m.body, 'image_path', m.image_path, 'at', m.created_at)
        order by m.created_at)
      from public.messages m where m.conversation_id = c.id), '[]'::jsonb))
  from public.conversations c where c.public_token = p_token;
$$;

create or replace function public.send_customer_message(p_token uuid, p_body text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c public.conversations;
  v_body text := public._clean(p_body, 2000);
  v_bot_on boolean := coalesce((public._setting('bot_enabled') #>> '{}')::boolean, false);
  v_answer text;
  v_handoff text := coalesce(public._setting('bot_handoff_message') #>> '{}',
    'Gracias por escribirnos. Una persona del equipo te responderá lo antes posible.');
  v_lower text;
begin
  select * into c from public.conversations where public_token = p_token for update;
  if not found then raise exception 'conversacion_no_encontrada'; end if;
  if v_body is null then raise exception 'mensaje_vacio'; end if;
  if (select count(*) from public.messages where conversation_id = c.id and sender = 'cliente'
      and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'demasiados_mensajes';
  end if;

  insert into public.messages (conversation_id, sender, body) values (c.id, 'cliente', v_body);
  update public.conversations set last_message_at = now(), unread_admin = unread_admin + 1,
    status = case when status = 'atendida' then 'abierta' else status end
  where id = c.id;

  -- La atención humana tiene prioridad: si ya se pidió una persona, el bot no interviene.
  if v_bot_on and not c.needs_human then
    v_lower := lower(v_body);
    if v_lower ~ '(humano|persona|asesor|agente|alguien real)' then
      v_answer := null;
    else
      select f.answer into v_answer
      from public.faq_entries f
      where f.active and exists (
        select 1 from unnest(f.keywords) k where length(trim(k)) > 1 and v_lower like '%' || lower(trim(k)) || '%')
      order by (select count(*) from unnest(f.keywords) k
                where length(trim(k)) > 1 and v_lower like '%' || lower(trim(k)) || '%') desc, f.sort
      limit 1;
    end if;

    if v_answer is not null then
      insert into public.messages (conversation_id, sender, body) values (c.id, 'bot', v_answer);
    else
      insert into public.messages (conversation_id, sender, body) values (c.id, 'bot', v_handoff);
      update public.conversations set needs_human = true, status = 'pendiente' where id = c.id;
    end if;
  else
    update public.conversations set needs_human = true, status = 'pendiente' where id = c.id;
  end if;

  return public.get_conversation(p_token);
end $$;

-- ---------------------------------------------------------------------
-- Eventos comerciales (vistas, clics) — solo tipos permitidos
-- ---------------------------------------------------------------------
create or replace function public.log_event(p_type text, p_section text, p_product uuid default null,
                                            p_category uuid default null, p_meta jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_type not in ('vista_producto', 'agregar_carrito', 'clic_buscar_foto', 'vista_referencia') then return; end if;
  insert into public.events (type, section, product_id, category_id, meta)
  values (p_type, case when p_section in ('men', 'women') then p_section::public.section_t end,
          p_product, p_category, p_meta);
end $$;

-- ---------------------------------------------------------------------
-- Administración: cambio de estado con historial
-- ---------------------------------------------------------------------
create or replace function public.admin_set_status(p_entity text, p_id uuid, p_status public.flow_status_t,
                                                   p_note_public text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'no_autorizado'; end if;
  if p_entity = 'request' then
    update public.requests set status = p_status,
      located = case when p_status = 'producto_localizado' then true
                     when p_status = 'sin_disponibilidad' then false else located end,
      proposal_sent_at = case when p_status = 'cotizacion_enviada' then coalesce(proposal_sent_at, now()) else proposal_sent_at end
    where id = p_id;
  elsif p_entity = 'order' then
    update public.orders set status = p_status where id = p_id;
  else
    raise exception 'entidad_invalida';
  end if;
  insert into public.status_history (entity_type, entity_id, status, note_public, created_by)
  values (p_entity, p_id, p_status, public._clean(p_note_public, 1000), auth.uid());
end $$;

-- Convierte una alternativa aceptada en un pedido listo para pagar
create or replace function public.admin_order_from_alternative(p_alternative uuid, p_shipping numeric default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a public.alternatives;
  r public.requests;
  o public.orders;
begin
  if not public.is_admin() then raise exception 'no_autorizado'; end if;
  select * into a from public.alternatives where id = p_alternative;
  if not found then raise exception 'alternativa_invalida'; end if;
  if a.final_price is null then raise exception 'precio_requerido'; end if;
  select * into r from public.requests where id = a.request_id;

  insert into public.orders (section, source, request_id, customer_name, customer_whatsapp, customer_email,
                             user_id, status, requires_confirmation, subtotal, shipping, total)
  values (r.section, 'propuesta', r.id, r.customer_name, r.customer_whatsapp, r.customer_email, r.user_id,
          'pendiente_pago', false, a.final_price, coalesce(p_shipping, 0), a.final_price + coalesce(p_shipping, 0))
  returning * into o;

  insert into public.order_items (order_id, alternative_id, name, brand, model, size, size_system, color,
                                  quantity, unit_price, availability, image_path)
  values (o.id, a.id, coalesce(nullif(a.name, ''), 'Producto'), a.brand, a.model, a.size, a.size_system, a.color,
          1, a.final_price, case when a.availability_confirmed then 'confirmada'::public.availability_t
                                 else 'requiere_confirmacion'::public.availability_t end,
          (select coalesce(thumb_path, path) from public.alternative_images where alternative_id = a.id order by sort limit 1));

  insert into public.status_history (entity_type, entity_id, status, note_public, created_by)
  values ('order', o.id, 'pendiente_pago', 'Pedido creado a partir de tu propuesta. Ya puedes realizar el pago.', auth.uid());

  perform public.admin_set_status('request', r.id, 'pendiente_pago', 'Preparamos tu pedido. Ya puedes pagarlo.');

  return jsonb_build_object('order_id', o.id, 'code', o.code, 'token', o.public_token);
end $$;

-- Permisos de ejecución
revoke execute on function public.admin_set_status(text, uuid, public.flow_status_t, text) from public, anon;
revoke execute on function public.admin_order_from_alternative(uuid, numeric) from public, anon;
revoke execute on function public._setting(text) from public, anon, authenticated;
grant execute on function public.admin_set_status(text, uuid, public.flow_status_t, text) to authenticated;
grant execute on function public.admin_order_from_alternative(uuid, numeric) to authenticated;
