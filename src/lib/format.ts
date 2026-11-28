const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function money(n: number | string | null | undefined) {
  if (n === null || n === undefined || n === "") return null;
  const v = typeof n === "string" ? Number(n) : n;
  if (!Number.isFinite(v)) return null;
  return mxn.format(v);
}

export function dateShort(d: string | null | undefined) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
}

export function dateTime(d: string | null | undefined) {
  if (!d) return "";
  return new Date(d).toLocaleString("es-MX", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

export function publicImage(bucket: string, path: string | null | undefined) {
  if (!path) return null;
  // Rutas que empiezan con "/" son imágenes de muestra dentro de la propia página (carpeta public)
  if (path.startsWith("/")) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Traduce los códigos de error de la base de datos a mensajes comprensibles. */
const ERRORS: Record<string, string> = {
  solicitud_rechazada: "No pudimos procesar el envío. Intenta de nuevo.",
  seccion_invalida: "Elige MEN o WOMEN.",
  nombre_requerido: "Escribe tu nombre completo.",
  whatsapp_invalido: "Revisa tu número de WhatsApp. Incluye el código de país, por ejemplo +52.",
  correo_invalido: "Revisa tu correo electrónico.",
  consentimiento_requerido: "Debes aceptar el aviso de privacidad para continuar.",
  foto_requerida: "Agrega al menos una fotografía.",
  demasiadas_fotos: "Puedes enviar hasta 8 fotografías.",
  foto_invalida: "Una de las fotografías no se subió correctamente. Quítala y vuelve a agregarla.",
  demasiadas_solicitudes: "Recibimos varias solicitudes tuyas en poco tiempo. Espera un momento e intenta de nuevo.",
  demasiados_pedidos: "Recibimos varios pedidos en poco tiempo. Espera un momento e intenta de nuevo.",
  carrito_vacio: "Tu carrito está vacío.",
  demasiados_productos: "Tu carrito tiene demasiados productos.",
  producto_no_disponible: "Uno de los productos ya no está disponible. Revisa tu carrito.",
  talla_requerida: "Selecciona una talla válida para cada producto.",
  color_requerido: "Selecciona un color válido para cada producto.",
  propuesta_no_disponible: "Esta propuesta todavía no está disponible.",
  propuesta_cerrada: "Esta propuesta ya fue cerrada.",
  alternativa_invalida: "Esa opción ya no está disponible.",
  mensaje_vacio: "Escribe un mensaje.",
  demasiados_mensajes: "Enviaste muchos mensajes seguidos. Espera unos minutos.",
  contacto_requerido: "Escribe tu WhatsApp o correo para poder responderte.",
  no_autorizado: "No tienes permiso para hacer esto.",
  precio_requerido: "Agrega el precio final antes de crear el pedido.",
};

export function friendlyError(err: unknown): string {
  const msg =
    typeof err === "string"
      ? err
      : err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : "";
  for (const key of Object.keys(ERRORS)) {
    if (msg.includes(key)) return ERRORS[key];
  }
  if (msg.toLowerCase().includes("fetch")) return "Sin conexión. Revisa tu internet e intenta de nuevo.";
  if (msg.includes("exceeded the maximum allowed size") || msg.includes("Payload too large"))
    return "La imagen es demasiado grande.";
  return "Algo salió mal. Intenta de nuevo.";
}

export function waLink(phone: string, text: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
