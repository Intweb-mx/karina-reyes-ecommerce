/* Llamadas del editor al servidor y preparación de fotos en el navegador. */
export type Result<T> = { ok: true; data: T } | { ok: false; message: string };

async function request<T>(url: string, init?: RequestInit): Promise<Result<T>> {
  try {
    const response = await fetch(url, { ...init, cache: "no-store", credentials: "same-origin" });
    const data = await response.json();
    return response.ok ? { ok: true, data: data as T } : { ok: false, message: data?.error?.message ?? "No se pudo completar." };
  } catch {
    return { ok: false, message: "No pudimos conectar con el servidor. Inténtalo de nuevo." };
  }
}

export const loadDocument = <T>(key: string) => request<T>(`/api/panel/contenido?key=${encodeURIComponent(key)}`);
export const change = <T = unknown>(body: Record<string, unknown>) => request<T>("/api/panel/contenido", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export type Photo = { src: string; width: number; height: number; name?: string };
export const listPhotos = () => request<{ photos: Photo[] }>("/api/panel/contenido/fotos");

const MAX_SIDE = 2000;

/** Reduce la foto a 2000 px y la convierte a WebP antes de subirla (las del celular pesan demasiado). */
export async function uploadPhoto(file: File): Promise<Result<Photo>> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { ok: false, message: "No pudimos abrir esa foto. Usa JPG, PNG o WebP." };
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) return { ok: false, message: "No pudimos preparar la foto." };
  const params = new URLSearchParams({ name: file.name, width: String(canvas.width), height: String(canvas.height) });
  return request<Photo>(`/api/panel/contenido/fotos?${params}`, { method: "POST", headers: { "content-type": blob.type }, body: blob });
}
