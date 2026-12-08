import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import * as content from "@/server/content/service";
import { CONTENT_TAG } from "@/server/content/read";
import { getDb } from "@/server/presale/runtime";
import { adminRoute } from "@/server/store/admin-http";

const respond = <T>(result: content.ContentResult<T>) =>
  result.ok ? Response.json(result.data ?? {}, { headers: { "cache-control": "private, no-store" } }) : Response.json({ error: { message: result.message } }, { status: result.status });

export async function GET(request: Request) {
  return adminRoute("content_load", request, async () => respond(await content.loadForEditor(getDb(), new URL(request.url).searchParams.get("key") ?? "")));
}

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), key: z.string(), data: z.unknown() }),
  z.object({ action: z.literal("publish"), key: z.string(), data: z.unknown() }),
  z.object({ action: z.literal("discard"), key: z.string() }),
  z.object({ action: z.literal("restore"), key: z.string(), versionId: z.string() }),
  z.object({ action: z.literal("createPage"), title: z.string().max(80) }),
  z.object({ action: z.literal("deletePage"), id: z.string() }),
]);

export async function POST(request: Request) {
  return adminRoute("content_change", request, async (actor) => {
    const raw = await request.text();
    if (raw.length > 600_000) return respond({ ok: false, status: 413, message: "Demasiado contenido." });
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      json = null;
    }
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) return respond({ ok: false, status: 400, message: "Petición no válida." });
    const body = parsed.data;
    const db = getDb();
    const result =
      body.action === "save" ? await content.saveDraft(db, body.key, body.data, actor.email)
      : body.action === "publish" ? await content.publish(db, body.key, body.data, actor.email)
      : body.action === "discard" ? await content.discard(db, body.key)
      : body.action === "restore" ? await content.restore(db, body.key, body.versionId, actor.email)
      : body.action === "createPage" ? await content.createPage(db, body.title, actor.email)
      : await content.deletePage(db, body.id);
    if (result.ok && (body.action === "publish" || body.action === "deletePage")) {
      revalidateTag(CONTENT_TAG, { expire: 0 });
      revalidatePath("/", "layout");
    }
    if (result.ok && body.action !== "save") {
      await actor.audit({ action: `content.${body.action}`, targetType: "content", targetId: "key" in body ? body.key : "id" in body ? `page:${body.id}` : body.title });
    }
    return respond(result);
  });
}
