import "server-only";
import { getContentDocument } from "@inttimo/database";
import { unstable_cache } from "next/cache";
import { defaultLegal, defaultPage, defaultSite } from "../../lib/content/defaults";
import { BUILTIN_PAGES, PAGE_ID, type BuiltinPage, type LegalDoc, type PageContent, type SiteContent } from "../../lib/content/documents";
import { toLegalDocument } from "../../lib/content/legal";
import { getDb } from "../presale/runtime";

export const CONTENT_TAG = "content";

const cachedPublished = unstable_cache(async (key: string) => (await getContentDocument(getDb(), key))?.published ?? null, ["content-published"], { tags: [CONTENT_TAG], revalidate: 300 });

/** Lo publicado, o null. Si la base falla el sitio sigue con el contenido del código. */
async function published<T>(key: string): Promise<T | null> {
  try {
    return (await cachedPublished(key)) as T | null;
  } catch (error) {
    console.error(JSON.stringify({ level: "error", msg: "content_read_failed", key, error: String(error) }));
    return null;
  }
}

export async function getSite(): Promise<SiteContent> {
  return (await published<SiteContent>("site")) ?? defaultSite();
}

export async function getPage(id: string): Promise<PageContent | null> {
  if (!PAGE_ID.test(id)) return null;
  return (await published<PageContent>(`page:${id}`)) ?? (id in BUILTIN_PAGES ? defaultPage(id as BuiltinPage) : null);
}

export async function getLegal(slug: string) {
  return toLegalDocument(slug, (await published<LegalDoc>(`legal:${slug}`)) ?? defaultLegal(slug)!);
}
