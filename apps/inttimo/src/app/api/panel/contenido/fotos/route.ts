import { listContentMedia } from "@inttimo/database";
import { addPhoto, MAX_PHOTO_BYTES } from "@/server/content/service";
import { getDb } from "@/server/presale/runtime";
import { adminRoute } from "@/server/store/admin-http";

export async function GET(request: Request) {
  return adminRoute("content_photos", request, async () => {
    const photos = (await listContentMedia(getDb())).map((photo) => ({ src: `/media/${photo.id}`, width: photo.width, height: photo.height, name: photo.name }));
    return Response.json({ photos }, { headers: { "cache-control": "private, no-store" } });
  });
}

/** El cuerpo es la foto ya reducida por el navegador; nombre y tamaño van en la URL. */
export async function POST(request: Request) {
  return adminRoute("content_photo_upload", request, async (actor) => {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_PHOTO_BYTES) return Response.json({ error: { message: "La foto pesa demasiado (máximo 3 MB)." } }, { status: 413 });
    const params = new URL(request.url).searchParams;
    const result = await addPhoto(getDb(), new Uint8Array(await request.arrayBuffer()), { name: params.get("name") ?? "", width: Number(params.get("width")), height: Number(params.get("height")) }, actor.email);
    return result.ok ? Response.json(result.data) : Response.json({ error: { message: result.message } }, { status: result.status });
  });
}
