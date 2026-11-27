import type { Availability, FlowStatus, PublishStatus, Section } from "./types";

export const SECTIONS: Section[] = ["men", "women"];
export const SECTION_LABEL: Record<Section, string> = { men: "MEN", women: "WOMEN" };

export function isSection(s: string): s is Section {
  return s === "men" || s === "women";
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  confirmada: "Disponible",
  bajo_pedido: "Bajo pedido",
  requiere_confirmacion: "Requiere confirmación",
  no_disponible: "Temporalmente no disponible",
};

export const AVAILABILITY_HELP: Record<Availability, string> = {
  confirmada: "Disponibilidad confirmada.",
  bajo_pedido: "Lo conseguimos para ti. Confirmamos precio, existencia y tiempo antes de cobrar.",
  requiere_confirmacion: "Debemos confirmar existencia con el proveedor antes de cobrar.",
  no_disponible: "Por ahora no está disponible. Puedes pedirnos que lo busquemos.",
};

export const PUBLISH_LABEL: Record<PublishStatus, string> = {
  borrador: "Borrador",
  publicado: "Publicado",
  oculto: "Oculto",
};

export const STATUS_LABEL: Record<FlowStatus, string> = {
  nueva_solicitud: "Nueva solicitud",
  en_revision: "En revisión",
  consultando_proveedor: "Consultando proveedor",
  producto_localizado: "Producto localizado",
  sin_disponibilidad: "Sin disponibilidad",
  cotizacion_preparada: "Cotización preparada",
  cotizacion_enviada: "Cotización enviada",
  cliente_interesado: "Cliente interesado",
  pendiente_pago: "Pendiente de pago",
  pagado: "Pagado",
  en_preparacion: "En preparación",
  en_transito: "En tránsito",
  entregado: "Entregado",
  cancelado: "Cancelado",
  cerrado: "Cerrado",
};

export const ALL_STATUSES = Object.keys(STATUS_LABEL) as FlowStatus[];

/** Estados que tienen sentido para solicitudes y para pedidos (para los selectores). */
export const REQUEST_STATUSES: FlowStatus[] = [
  "nueva_solicitud", "en_revision", "consultando_proveedor", "producto_localizado",
  "sin_disponibilidad", "cotizacion_preparada", "cotizacion_enviada", "cliente_interesado",
  "pendiente_pago", "cancelado", "cerrado",
];
export const ORDER_STATUSES: FlowStatus[] = [
  "en_revision", "pendiente_pago", "pagado", "en_preparacion", "en_transito", "entregado",
  "cancelado", "cerrado",
];

export const STATUS_TONE: Partial<Record<FlowStatus, "new" | "work" | "ok" | "warn" | "bad" | "muted">> = {
  nueva_solicitud: "new",
  en_revision: "work",
  consultando_proveedor: "work",
  producto_localizado: "ok",
  sin_disponibilidad: "bad",
  cotizacion_preparada: "work",
  cotizacion_enviada: "work",
  cliente_interesado: "new",
  pendiente_pago: "warn",
  pagado: "ok",
  en_preparacion: "work",
  en_transito: "work",
  entregado: "ok",
  cancelado: "bad",
  cerrado: "muted",
};

export const INFO_PAGE_SLUGS = [
  "privacidad", "terminos", "envios", "cambios", "devoluciones", "cancelaciones", "pagos",
  "como-comprar", "bajo-pedido",
];

export const REFERENCES_MESSAGE =
  "Estos son algunos de los productos que hemos conseguido y entregado anteriormente. Si buscas alguno similar o tienes otro en mente, envíanos una fotografía y te ayudamos a localizarlo.";

export const STORAGE_BUCKETS = {
  catalogo: "catalogo",
  referencias: "referencias",
  propuestas: "propuestas",
  solicitudes: "solicitudes",
  interno: "interno",
} as const;
