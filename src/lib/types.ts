export type Section = "men" | "women";
export type Availability = "confirmada" | "bajo_pedido" | "requiere_confirmacion" | "no_disponible";
export type PublishStatus = "borrador" | "publicado" | "oculto";
export type FlowStatus =
  | "nueva_solicitud" | "en_revision" | "consultando_proveedor" | "producto_localizado"
  | "sin_disponibilidad" | "cotizacion_preparada" | "cotizacion_enviada" | "cliente_interesado"
  | "pendiente_pago" | "pagado" | "en_preparacion" | "en_transito" | "entregado"
  | "cancelado" | "cerrado";

export type Category = {
  id: string;
  slug: string;
  name: string;
  sort: number;
  active: boolean;
  default_size_system_id: string | null;
  hover_image_men?: string | null;
  hover_image_women?: string | null;
};

export type SizeSystem = { id: string; code: string; name: string; kind: string; sort: number };
export type Size = { id: string; system_id: string; label: string; sort: number };
export type Color = { id: string; name: string; hex: string | null; sort: number };

export type ImageRow = {
  id: string;
  path: string;
  thumb_path: string | null;
  width?: number | null;
  height?: number | null;
  sort: number;
};

export type Product = {
  id: string;
  section: Section;
  category_id: string | null;
  slug: string;
  name: string;
  brand: string | null;
  model: string | null;
  description: string | null;
  price: number | null;
  currency: string;
  size_system_id: string | null;
  sizes: string[];
  colors: string[];
  measurements: string | null;
  availability: Availability;
  lead_time: string | null;
  status: PublishStatus;
  featured: boolean;
  sort: number;
  created_at: string;
  updated_at: string;
  product_images?: ImageRow[];
};

export type SoldReference = {
  id: string;
  section: Section;
  category_id: string | null;
  name: string;
  brand: string | null;
  model: string | null;
  description: string | null;
  sold_on: string | null;
  status: PublishStatus;
  featured: boolean;
  sort: number;
  created_at: string;
  reference_images?: ImageRow[];
};

export type HistoryEntry = { status: FlowStatus; note: string | null; at: string };
