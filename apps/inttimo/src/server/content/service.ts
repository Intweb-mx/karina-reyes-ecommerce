/* Operaciones del panel sobre el contenido. Sin dependencias de Next para poder probarlas con PGlite. */
import {
  deleteContentDocument,
  discardContentDraft,
  getContentDocument,
  getContentVersion,
  insertContentMedia,
  listContentDocuments,
  listContentVersions,
  publishContent,
  saveContentDraft,
  type Database,
} from "@inttimo/database";
import { detectFileType } from "@inttimo/storage";
import { z } from "zod";
import { defaultLegal, defaultPage, defaultProduct, defaultSite } from "../../lib/content/defaults.ts";
import { emptyObject } from "../../lib/content/fields.ts";
import { BUILTIN_PAGES, PAGE_ID, productFields, schemaFor, type BuiltinPage, type PageContent } from "../../lib/content/documents.ts";

export type ContentResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string };
const ok = <T>(data: T): ContentResult<T> => ({ ok: true, data });
const fail = (status: number, message: string): ContentResult<never> => ({ ok: false, status, message });

export function defaultFor(key: string): unknown {
  if (key === "site") return defaultSite();
  const [kind, id = ""] = key.split(":");
  if (kind === "page") return id in BUILTIN_PAGES ? defaultPage(id as BuiltinPage) : null;
  if (kind === "product") return defaultProduct(id) ?? emptyObject(productFields);
  if (kind === "legal") return defaultLegal(id);
  return null;
}

export type EditorDocument = { key: string; data: unknown; hasDraft: boolean; publishedAt: string | null; versions: { id: string; at: string; by: string }[] };

export async function loadForEditor(db: Database, key: string): Promise<ContentResult<EditorDocument>> {
  if (!schemaFor(key)) return fail(404, "No existe ese contenido.");
  const row = await getContentDocument(db, key);
  const data = row?.draft ?? row?.published ?? defaultFor(key);
  if (data === null) return fail(404, "No existe ese contenido.");
  const versions = await listContentVersions(db, key);
  return ok({
    key,
    data,
    hasDraft: row?.draft != null,
    publishedAt: row?.publishedAt?.toISOString() ?? null,
    versions: versions.map((version) => ({ id: version.id, at: version.createdAt.toISOString(), by: version.publishedBy })),
  });
}

function validate(key: string, data: unknown): ContentResult<unknown> {
  const schema = schemaFor(key);
  if (!schema) return fail(404, "No existe ese contenido.");
  const parsed = schema.safeParse(data);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Revisa los datos.");
  return ok(parsed.data);
}

export async function saveDraft(db: Database, key: string, data: unknown, actor: string): Promise<ContentResult<null>> {
  const valid = validate(key, data);
  if (!valid.ok) return valid;
  await saveContentDraft(db, key, valid.data, actor);
  return ok(null);
}

export async function publish(db: Database, key: string, data: unknown, actor: string): Promise<ContentResult<null>> {
  const valid = validate(key, data);
  if (!valid.ok) return valid;
  await publishContent(db, key, valid.data, actor);
  return ok(null);
}

export async function discard(db: Database, key: string): Promise<ContentResult<null>> {
  const row = await getContentDocument(db, key);
  // Una página nueva que nunca se publicó desaparece al descartar su borrador.
  if (row && row.published == null && defaultFor(key) === null) await deleteContentDocument(db, key);
  else await discardContentDraft(db, key);
  return ok(null);
}

/** Una versión anterior vuelve como borrador: se revisa en la vista previa y se publica. */
export async function restore(db: Database, key: string, versionId: string, actor: string): Promise<ContentResult<null>> {
  const version = z.uuid().safeParse(versionId).success ? await getContentVersion(db, versionId) : null;
  if (!version || version.key !== key) return fail(404, "No encontramos esa versión.");
  return saveDraft(db, key, version.data, actor);
}

export const pageSlug = (title: string) =>
  title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export type PageEntry = { id: string; title: string; path: string; builtin: boolean; hasDraft: boolean; live: boolean };

export async function listPages(db: Database): Promise<PageEntry[]> {
  const rows = new Map((await listContentDocuments(db, "page:")).map((row) => [row.key.slice(5), row]));
  const builtin = Object.entries(BUILTIN_PAGES).map(([id, page]) => ({ id, title: page.label, path: page.path as string, builtin: true, hasDraft: rows.get(id)?.draft != null, live: true }));
  const custom = [...rows]
    .filter(([id]) => !(id in BUILTIN_PAGES))
    .map(([id, row]) => ({ id, title: ((row.published ?? row.draft) as PageContent).title, path: `/p/${id}`, builtin: false, hasDraft: row.draft != null, live: row.published != null }));
  return [...builtin, ...custom];
}

export async function createPage(db: Database, title: string, actor: string): Promise<ContentResult<{ key: string }>> {
  const id = pageSlug(title);
  if (!PAGE_ID.test(id)) return fail(400, "Escribe un nombre para la página.");
  if (id in BUILTIN_PAGES || (await getContentDocument(db, `page:${id}`))) return fail(409, "Ya existe una página con ese nombre.");
  const page: PageContent = { title: title.trim(), description: "", blocks: [{ id: "portada", type: "hero", data: { eyebrow: "inttimo", title: title.trim(), body: "", image: { src: "", width: 0, height: 0, alt: "" }, tone: "light", size: "sm", primaryLabel: "", primaryHref: "", secondaryLabel: "", secondaryHref: "" } }] };
  const saved = await saveDraft(db, `page:${id}`, page, actor);
  return saved.ok ? ok({ key: `page:${id}` }) : saved;
}

export async function deletePage(db: Database, id: string): Promise<ContentResult<null>> {
  if (id in BUILTIN_PAGES || !PAGE_ID.test(id)) return fail(400, "Esa página no se puede borrar. Puedes ocultar sus bloques.");
  await deleteContentDocument(db, `page:${id}`);
  return ok(null);
}

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export async function addPhoto(db: Database, bytes: Uint8Array, meta: { name: string; width: number; height: number }, actor: string): Promise<ContentResult<{ src: string; width: number; height: number }>> {
  if (!bytes.length || bytes.length > MAX_PHOTO_BYTES) return fail(400, "La foto pesa demasiado (máximo 3 MB).");
  const detected = detectFileType(bytes);
  const type = detected?.mimeType;
  if (!type || !["image/jpeg", "image/png", "image/webp"].includes(type)) return fail(400, "Solo fotos JPG, PNG o WebP.");
  const size = z.object({ width: z.number().int().min(1).max(10_000), height: z.number().int().min(1).max(10_000) }).safeParse(meta);
  if (!size.success) return fail(400, "No pudimos leer el tamaño de la foto.");
  const id = await insertContentMedia(db, { data: bytes, contentType: type, width: size.data.width, height: size.data.height, name: meta.name.slice(0, 120) || "foto", createdBy: actor });
  return ok({ src: `/media/${id}`, width: size.data.width, height: size.data.height });
}
