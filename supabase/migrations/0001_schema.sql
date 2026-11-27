-- =====================================================================
-- HYPE · Esquema principal
-- Tablas, tipos, índices, triggers y Row Level Security (RLS).
-- Regla general: las tablas con datos privados (solicitudes, pedidos,
-- costos, mensajes) son SOLO para administradores. Los clientes acceden
-- a lo suyo únicamente a través de funciones seguras (ver 0003_rpc.sql).
-- =====================================================================

-- ---------- Tipos ----------
create type public.section_t as enum ('men', 'women');

create type public.availability_t as enum (
  'confirmada',            -- disponibilidad confirmada por el administrador
  'bajo_pedido',           -- se consigue bajo pedido
  'requiere_confirmacion', -- hay que confirmar con el proveedor
  'no_disponible'          -- temporalmente no disponible
);

create type public.publish_status_t as enum ('borrador', 'publicado', 'oculto');

create type public.flow_status_t as enum (
  'nueva_solicitud', 'en_revision', 'consultando_proveedor', 'producto_localizado',
  'sin_disponibilidad', 'cotizacion_preparada', 'cotizacion_enviada', 'cliente_interesado',
  'pendiente_pago', 'pagado', 'en_preparacion', 'en_transito', 'entregado',
  'cancelado', 'cerrado'
);

-- ---------- Utilidades ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- Perfiles y roles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  whatsapp text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Catálogos auxiliares (tallas, colores, categorías) ----------
create table public.size_systems (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,          -- MX, US, UK, EU, ROPA, UNICA
  name text not null,
  kind text not null default 'otro' check (kind in ('calzado', 'ropa', 'otro')),
  sort int not null default 0
);

create table public.sizes (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null references public.size_systems (id) on delete cascade,
  label text not null,
  sort int not null default 0,
  unique (system_id, label)
);
create index sizes_system_idx on public.sizes (system_id, sort);

-- Tabla de equivalencias configurable (no se asumen equivalencias universales)
create table public.size_equivalences (
  id uuid primary key default gen_random_uuid(),
  section public.section_t,
  mx text, us text, uk text, eu text, cm text,
  sort int not null default 0
);

create table public.colors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  hex text,
  sort int not null default 0
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  default_size_system_id uuid references public.size_systems (id) on delete set null,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index categories_size_system_idx on public.categories (default_size_system_id);

-- ---------- Catálogo ----------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  section public.section_t not null,
  category_id uuid references public.categories (id) on delete set null,
  slug text not null unique,
  name text not null default '',
  brand text,
  model text,
  description text,
  price numeric(12, 2) check (price is null or price >= 0),
  currency text not null default 'MXN',
  size_system_id uuid references public.size_systems (id) on delete set null,
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  measurements text,
  availability public.availability_t not null default 'requiere_confirmacion',
  lead_time text,
  status public.publish_status_t not null default 'borrador',
  featured boolean not null default false,
  sort int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_public_idx on public.products (section, status, sort);
create index products_category_idx on public.products (category_id);
create index products_size_system_idx on public.products (size_system_id);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- La portada es la imagen con sort más bajo.
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null,
  thumb_path text,
  width int, height int,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_idx on public.product_images (product_id, sort);

-- ---------- Referencias (productos vendidos anteriormente) ----------
create table public.sold_references (
  id uuid primary key default gen_random_uuid(),
  section public.section_t not null,
  category_id uuid references public.categories (id) on delete set null,
  name text not null default '',
  brand text,
  model text,
  description text,
  sold_on date,
  status public.publish_status_t not null default 'borrador',
  featured boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sold_references_public_idx on public.sold_references (section, status, sort);
create index sold_references_category_idx on public.sold_references (category_id);
create trigger sold_references_touch before update on public.sold_references
  for each row execute function public.touch_updated_at();

create table public.reference_images (
  id uuid primary key default gen_random_uuid(),
  reference_id uuid not null references public.sold_references (id) on delete cascade,
  path text not null,
  thumb_path text,
  width int, height int,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index reference_images_idx on public.reference_images (reference_id, sort);

-- ---------- Solicitudes por fotografía ----------
create sequence public.request_code_seq start 1001;

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('S-' || nextval('public.request_code_seq')::text),
  public_token uuid not null unique default gen_random_uuid(),
  section public.section_t not null,
  category_id uuid references public.categories (id) on delete set null,
  brand text,
  model text,
  description text,
  size_system text,
  size text,
  color text,
  notes text,
  customer_name text not null,
  customer_whatsapp text not null,
  customer_email text not null,
  customer_key text generated always as (lower(trim(customer_email))) stored,
  privacy_consent_at timestamptz not null,
  status public.flow_status_t not null default 'nueva_solicitud',
  located boolean,                       -- true = localizado, false = no localizado
  proposal_sent_at timestamptz,
  customer_response text check (customer_response in ('interesado', 'mas_info', 'ninguna')),
  customer_response_at timestamptz,
  customer_message text,
  user_id uuid references auth.users (id) on delete set null,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index requests_status_idx on public.requests (status, created_at desc);
create index requests_section_idx on public.requests (section, created_at desc);
create index requests_customer_idx on public.requests (customer_key);
create index requests_category_idx on public.requests (category_id);
create index requests_user_idx on public.requests (user_id);
create index requests_ip_idx on public.requests (ip_hash, created_at);
create trigger requests_touch before update on public.requests
  for each row execute function public.touch_updated_at();

create table public.request_images (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  path text not null unique,
  sort int not null default 0
);
create index request_images_idx on public.request_images (request_id, sort);

-- ---------- Alternativas / cotizaciones (preparadas manualmente) ----------
create table public.alternatives (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  -- Datos visibles para el cliente (solo si visible = true y la propuesta fue enviada)
  name text not null default '',
  brand text,
  model text,
  description text,
  size text,
  size_system text,
  color text,
  final_price numeric(12, 2) check (final_price is null or final_price >= 0),
  availability_confirmed boolean not null default false,
  lead_time text,
  observations text,
  visible boolean not null default false,
  sort int not null default 0,
  customer_choice text check (customer_choice in ('interesado', 'mas_info')),
  -- Datos PRIVADOS (solo administrador)
  supplier_name text,
  supplier_ref text,
  supplier_price numeric(12, 2),
  intl_shipping numeric(12, 2),
  other_costs numeric(12, 2),
  desired_margin_pct numeric(6, 2),
  quote_expires_at date,
  total_cost numeric(12, 2) generated always as
    (coalesce(supplier_price, 0) + coalesce(intl_shipping, 0) + coalesce(other_costs, 0)) stored,
  profit numeric(12, 2) generated always as
    (final_price - (coalesce(supplier_price, 0) + coalesce(intl_shipping, 0) + coalesce(other_costs, 0))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index alternatives_request_idx on public.alternatives (request_id, sort);
create trigger alternatives_touch before update on public.alternatives
  for each row execute function public.touch_updated_at();

create table public.alternative_images (
  id uuid primary key default gen_random_uuid(),
  alternative_id uuid not null references public.alternatives (id) on delete cascade,
  path text not null,
  thumb_path text,
  sort int not null default 0
);
create index alternative_images_idx on public.alternative_images (alternative_id, sort);

-- ---------- Pedidos y pagos ----------
create sequence public.order_code_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('P-' || nextval('public.order_code_seq')::text),
  public_token uuid not null unique default gen_random_uuid(),
  section public.section_t not null,
  source text not null default 'carrito' check (source in ('carrito', 'propuesta', 'manual')),
  request_id uuid references public.requests (id) on delete set null,
  customer_name text not null,
  customer_whatsapp text not null,
  customer_email text not null,
  customer_key text generated always as (lower(trim(customer_email))) stored,
  user_id uuid references auth.users (id) on delete set null,
  status public.flow_status_t not null default 'en_revision',
  requires_confirmation boolean not null default true,
  subtotal numeric(12, 2),
  shipping numeric(12, 2),
  total numeric(12, 2),
  currency text not null default 'MXN',
  shipping_address text,
  delivery_info text,        -- paquetería, guía, etc. (visible para el cliente)
  customer_notes text,
  privacy_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_customer_idx on public.orders (customer_key);
create index orders_request_idx on public.orders (request_id);
create index orders_user_idx on public.orders (user_id);
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  alternative_id uuid references public.alternatives (id) on delete set null,
  name text not null,
  brand text,
  model text,
  size text,
  size_system text,
  color text,
  quantity int not null default 1 check (quantity between 1 and 20),
  unit_price numeric(12, 2),
  availability public.availability_t,
  image_path text
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
create index order_items_alternative_idx on public.order_items (alternative_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'mercadopago',
  preference_id text,
  payment_id text unique,
  status text,
  status_detail text,
  amount numeric(12, 2),
  method text,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create trigger payments_touch before update on public.payments
  for each row execute function public.touch_updated_at();

-- ---------- Historial y notas internas ----------
create table public.status_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('request', 'order')),
  entity_id uuid not null,
  status public.flow_status_t not null,
  note_public text,          -- visible para el cliente
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index status_history_idx on public.status_history (entity_type, entity_id, created_at);
create index status_history_by_idx on public.status_history (created_by);

create table public.internal_notes (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('request', 'order', 'conversation')),
  entity_id uuid not null,
  note text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index internal_notes_idx on public.internal_notes (entity_type, entity_id, created_at);
create index internal_notes_by_idx on public.internal_notes (created_by);

-- ---------- Atención al cliente ----------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  public_token uuid not null unique default gen_random_uuid(),
  section public.section_t,
  customer_name text,
  customer_contact text,
  customer_email text,
  request_id uuid references public.requests (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  needs_human boolean not null default false,
  status text not null default 'abierta' check (status in ('abierta', 'pendiente', 'atendida')),
  unread_admin int not null default 0,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index conversations_idx on public.conversations (status, last_message_at desc);
create index conversations_request_idx on public.conversations (request_id);
create index conversations_order_idx on public.conversations (order_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender text not null check (sender in ('cliente', 'admin', 'bot')),
  body text,
  image_path text,
  created_at timestamptz not null default now()
);
create index messages_idx on public.messages (conversation_id, created_at);

create table public.faq_entries (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  keywords text[] not null default '{}',
  answer text not null,
  active boolean not null default true,
  sort int not null default 0
);

-- ---------- Configuración y textos ----------
create table public.settings (
  key text primary key,
  value jsonb,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.info_pages (
  slug text primary key,
  title text not null,
  content text not null default '',
  published boolean not null default false,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger info_pages_touch before update on public.info_pages
  for each row execute function public.touch_updated_at();

-- ---------- Eventos comerciales ----------
create table public.events (
  id bigint generated always as identity primary key,
  type text not null,
  section public.section_t,
  category_id uuid,
  product_id uuid,
  meta jsonb,
  created_at timestamptz not null default now()
);
create index events_idx on public.events (type, created_at desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.size_systems enable row level security;
alter table public.sizes enable row level security;
alter table public.size_equivalences enable row level security;
alter table public.colors enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.sold_references enable row level security;
alter table public.reference_images enable row level security;
alter table public.requests enable row level security;
alter table public.request_images enable row level security;
alter table public.alternatives enable row level security;
alter table public.alternative_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.status_history enable row level security;
alter table public.internal_notes enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.faq_entries enable row level security;
alter table public.settings enable row level security;
alter table public.info_pages enable row level security;
alter table public.events enable row level security;

-- Perfiles: cada quien ve el suyo; el admin ve y edita todos.
create policy profiles_self_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_admin_update on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Lectura pública de configuración del catálogo
create policy size_systems_read on public.size_systems for select to anon, authenticated using (true);
create policy sizes_read on public.sizes for select to anon, authenticated using (true);
create policy size_eq_read on public.size_equivalences for select to anon, authenticated using (true);
create policy colors_read on public.colors for select to anon, authenticated using (true);
create policy categories_read on public.categories for select to anon, authenticated using (active or (select public.is_admin()));
create policy faq_read on public.faq_entries for select to anon, authenticated using (active or (select public.is_admin()));
create policy settings_read on public.settings for select to anon, authenticated using (is_public or (select public.is_admin()));
create policy info_pages_read on public.info_pages for select to anon, authenticated using (published or (select public.is_admin()));

-- Productos y referencias: el público solo ve lo publicado.
create policy products_read on public.products for select to anon, authenticated
  using (status = 'publicado' or (select public.is_admin()));
create policy product_images_read on public.product_images for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.products p where p.id = product_id and p.status = 'publicado'));
create policy references_read on public.sold_references for select to anon, authenticated
  using (status = 'publicado' or (select public.is_admin()));
create policy reference_images_read on public.reference_images for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.sold_references r where r.id = reference_id and r.status = 'publicado'));

-- Administrador: insertar/editar/borrar en todas las tablas; leer las privadas.
do $$
declare t text;
begin
  foreach t in array array[
    'size_systems','sizes','size_equivalences','colors','categories','products','product_images',
    'sold_references','reference_images','requests','request_images','alternatives',
    'alternative_images','orders','order_items','payments','status_history','internal_notes',
    'conversations','messages','faq_entries','settings','info_pages','events'
  ] loop
    execute format('create policy %I on public.%I for insert to authenticated with check ((select public.is_admin()))', t || '_admin_ins', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t || '_admin_upd', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select public.is_admin()))', t || '_admin_del', t);
  end loop;
  foreach t in array array[
    'requests','request_images','alternatives','alternative_images','orders','order_items','payments',
    'status_history','internal_notes','conversations','messages','events'
  ] loop
    execute format('create policy %I on public.%I for select to authenticated using ((select public.is_admin()))', t || '_admin_sel', t);
  end loop;
end $$;
