"use client";

import { supabaseBrowser } from "./supabase/client";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"];
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith("image/") && !ACCEPTED.includes(file.type)) {
    return `"${file.name}" no es una imagen.`;
  }
  if (file.size > MAX_INPUT_BYTES) return `"${file.name}" pesa más de 25 MB.`;
  return null;
}

async function loadBitmap(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    } catch {
      /* intenta con <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function resize(source: ImageBitmap | HTMLImageElement, maxSide: number, quality: number) {
  const w = "naturalWidth" in source ? source.naturalWidth : source.width;
  const h = "naturalHeight" in source ? source.naturalHeight : source.height;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, cw, ch);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", quality));
  if (blob && blob.type === "image/webp") return { blob, width: cw, height: ch, ext: "webp" };
  // Safari antiguo no genera WebP: usar JPEG
  const jpg = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
  if (!jpg) throw new Error("No se pudo procesar la imagen");
  return { blob: jpg, width: cw, height: ch, ext: "jpg" };
}

/**
 * Optimiza una foto en el navegador antes de subirla: tamaño grande (hasta
 * 1800 px) y miniatura (640 px). Conserva la foto original sin filtros.
 */
export async function optimizeImage(file: File) {
  const bmp = await loadBitmap(file);
  const full = await resize(bmp, 1800, 0.86);
  const thumb = await resize(bmp, 640, 0.8);
  if ("close" in bmp) bmp.close();
  return { full, thumb };
}

function randomName() {
  return `${Date.now().toString(36)}-${crypto.randomUUID()}`;
}

export type UploadedImage = { path: string; thumb_path: string; width: number; height: number };

/** Sube una foto optimizada (y su miniatura) a un bucket público. */
export async function uploadOptimized(bucket: string, folder: string, file: File): Promise<UploadedImage> {
  const supabase = supabaseBrowser();
  const { full, thumb } = await optimizeImage(file);
  const base = `${folder}/${randomName()}`;
  const path = `${base}.${full.ext}`;
  const thumbPath = `${base}-t.${thumb.ext}`;
  const opts = { cacheControl: "31536000", upsert: false };
  const a = await supabase.storage.from(bucket).upload(path, full.blob, { ...opts, contentType: full.blob.type });
  if (a.error) throw a.error;
  const b = await supabase.storage.from(bucket).upload(thumbPath, thumb.blob, { ...opts, contentType: thumb.blob.type });
  if (b.error) throw b.error;
  return { path, thumb_path: thumbPath, width: full.width, height: full.height };
}

/** Sube una foto de cliente a la carpeta privada de solicitudes. */
export async function uploadRequestPhoto(file: File): Promise<string> {
  const supabase = supabaseBrowser();
  let blob: Blob = file;
  let ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  let contentType = file.type || "image/jpeg";
  try {
    const { full } = await optimizeImage(file);
    blob = full.blob;
    ext = full.ext;
    contentType = full.blob.type;
  } catch {
    // Si el navegador no puede procesarla (ej. HEIC), se sube tal cual.
  }
  const path = `pendientes/${randomName()}.${ext}`;
  const { error } = await supabase.storage
    .from("solicitudes")
    .upload(path, blob, { contentType, upsert: false });
  if (error) throw error;
  return path;
}

export async function removeFromStorage(bucket: string, paths: (string | null | undefined)[]) {
  const list = paths.filter(Boolean) as string[];
  if (!list.length) return;
  await supabaseBrowser().storage.from(bucket).remove(list);
}
