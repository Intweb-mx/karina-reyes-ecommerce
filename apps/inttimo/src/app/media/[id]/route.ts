import { getContentMedia } from "@inttimo/database";
import { z } from "zod";
import { getDb } from "@/server/presale/runtime";

/** Fotos subidas desde el panel. Cada subida tiene un id nuevo, así que se pueden guardar en caché para siempre. */
export async function GET(_request: Request, ctx: RouteContext<"/media/[id]">) {
  const { id } = await ctx.params;
  const media = z.uuid().safeParse(id).success ? await getContentMedia(getDb(), id) : null;
  if (!media) return new Response(null, { status: 404 });
  return new Response(Buffer.from(media.data), {
    headers: { "content-type": media.contentType, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
  });
}
