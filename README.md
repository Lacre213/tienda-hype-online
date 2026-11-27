# HYPE — tienda online

Tienda de sneakers, ropa y accesorios con dos universos visuales (**MEN** y **WOMEN**), catálogo administrable, búsqueda de productos por fotografía, propuestas de alternativas hechas a mano, carrito, pedidos, atención al cliente y estadísticas.

**Tecnología:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Storage, Auth) · Vercel · Mercado Pago (preparado, apagado).

---

## Cómo está organizado

| Parte | Dirección | Qué hace |
|---|---|---|
| Portada | `/` | Solo MEN y WOMEN. Fondo blanco. |
| Tienda | `/men`, `/women` | Inicio, catálogo, categorías, ficha de producto, referencias, buscar por foto, atención, carrito, mis pedidos. |
| Solicitud del cliente | `/{seccion}/solicitud/{enlace}` | Seguimiento y propuesta de alternativas (enlace privado). |
| Pedido del cliente | `/{seccion}/pedido/{enlace}` | Seguimiento y pago (enlace privado). |
| Panel | `/admin` | Administración completa (requiere iniciar sesión como administrador). |

Código principal:

```
src/app/                 páginas (tienda, panel, API)
src/components/shop/     componentes de la tienda
src/components/admin/    componentes del panel
src/lib/                 conexión a Supabase, formatos, fotos, estadísticas
supabase/migrations/     estructura de la base de datos (ya aplicada al proyecto "hypee")
```

## Base de datos (Supabase, proyecto "hypee")

Las migraciones en `supabase/migrations/` documentan todo lo creado:

- **0001_schema** — tablas, relaciones, índices y reglas de seguridad (RLS).
- **0002_storage** — carpetas de fotos: `catalogo`, `referencias`, `propuestas` (públicas) y `solicitudes`, `interno` (privadas).
- **0003_rpc** — funciones seguras que usa la tienda (enviar solicitud, crear pedido, ver propuesta, chat y bot, estados).
- **0004_seed** — tallas, categorías, colores, configuración vacía y páginas de políticas sin publicar.
- **0005–0009** — permisos, primer administrador y reordenar.

Principios de seguridad:

- Los clientes **nunca** leen las tablas privadas. Solo acceden a lo suyo con un enlace privado imposible de adivinar, o con su sesión (mismo correo).
- Costos, proveedores, márgenes y notas internas solo los ve el administrador.
- Los precios del carrito se toman de la base de datos, no del navegador.
- Un pedido solo pasa a **Pagado** con el webhook verificado de Mercado Pago, o manualmente por el administrador con una nota de verificación.
- Hay límites anti-spam en solicitudes, pedidos y mensajes, y un campo trampa para bots.

## Variables de entorno

Copia `.env.example` como `.env.local` para trabajar en tu computadora y agrega las mismas variables en **Vercel → Settings → Environment Variables**.

| Variable | Obligatoria | Dónde se obtiene |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí | Supabase → Project Settings → API Keys (publishable) |
| `NEXT_PUBLIC_SITE_URL` | Sí | La dirección de tu tienda en Vercel, por ejemplo `https://tienda-hype.vercel.app` |
| `SUPABASE_SECRET_KEY` | Para pagos | Supabase → API Keys → secret. **Nunca la compartas.** |
| `MERCADOPAGO_ACCESS_TOKEN` | Para pagos | Mercado Pago → Tus integraciones → Credenciales |
| `MERCADOPAGO_WEBHOOK_SECRET` | Para pagos | Mercado Pago → Tus integraciones → Webhooks |

## Publicar en Vercel

1. Entra a vercel.com → **Add New → Project** → importa el repositorio `tienda-hype-online`.
2. En **Environment Variables** agrega las tres variables obligatorias.
3. Presiona **Deploy**.
4. En Supabase → **Authentication → URL Configuration**:
   - **Site URL:** la dirección de Vercel.
   - **Redirect URLs:** agrega `https://TU-DOMINIO/auth/callback`.
5. Cada vez que se suben cambios a GitHub, Vercel publica automáticamente. Los productos, fotos y precios **no** necesitan despliegue: se cambian desde el panel y se ven al instante.

## Primer acceso al panel

1. Abre `/admin` y escribe tu correo. Te llega un enlace de acceso.
2. **La primera persona que entra queda como administradora.** Después nadie más puede reclamar ese permiso.
3. Para agregar otra persona administradora más adelante, ejecuta en Supabase → SQL Editor:
   `update public.profiles set role = 'admin' where email = 'correo@ejemplo.com';` (la persona debe haber iniciado sesión una vez).

> El servicio de correo incluido en Supabase tiene un límite bajo de envíos por hora. Para una tienda en operación conviene configurar un servicio propio (SMTP) en Supabase → Authentication → Emails.

## Activar pagos con Mercado Pago (cuando lo autorices)

1. Agrega en Vercel `SUPABASE_SECRET_KEY`, `MERCADOPAGO_ACCESS_TOKEN` (empieza con credenciales de **prueba**) y `MERCADOPAGO_WEBHOOK_SECRET`.
2. En Mercado Pago → Webhooks, configura la URL `https://TU-DOMINIO/api/webhooks/mercadopago` con el evento **Pagos**.
3. En el panel → Configuración → Tienda, activa **Pagos en línea**.
4. Haz pruebas con los usuarios de prueba de Mercado Pago antes de usar credenciales reales.

Los métodos disponibles (tarjetas, SPEI, meses sin intereses) dependen de la configuración de tu cuenta de Mercado Pago. La tienda no promete ninguno por su cuenta.

## Trabajar en tu computadora

```
npm install
npm run dev
```

Abre http://localhost:3000.

## Integraciones futuras (Instagram / TikTok)

La mensajería guarda las conversaciones en tablas propias (`conversations`, `messages`), así que se pueden agregar canales oficiales más adelante: Instagram Messaging API (Meta) o TikTok Business API. Requieren aprobación de cada plataforma. No se usan métodos no oficiales.
