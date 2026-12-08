import { desc, eq, like } from "drizzle-orm";
import type { Database } from "./client.ts";
import type { Executor } from "./presale.ts";
import { contentDocuments, contentMedia, contentVersions } from "./schema/content.ts";

export type ContentDocument = typeof contentDocuments.$inferSelect;

export async function getContentDocument(db: Database, key: string): Promise<ContentDocument | null> {
  const [row] = await db.select().from(contentDocuments).where(eq(contentDocuments.key, key));
  return row ?? null;
}

export function listContentDocuments(db: Executor, prefix = ""): Promise<ContentDocument[]> {
  return db.select().from(contentDocuments).where(like(contentDocuments.key, `${prefix}%`)).orderBy(contentDocuments.key);
}

export async function saveContentDraft(db: Database, key: string, draft: unknown, actor: string): Promise<void> {
  await db
    .insert(contentDocuments)
    .values({ key, draft, updatedBy: actor })
    .onConflictDoUpdate({ target: contentDocuments.key, set: { draft, updatedBy: actor, updatedAt: new Date() } });
}

/** Publica `data`: queda en vivo, se borra el borrador y se guarda una versión. */
export async function publishContent(db: Database, key: string, data: unknown, actor: string): Promise<void> {
  const now = new Date();
  const set = { draft: null, published: data, publishedAt: now, updatedBy: actor, updatedAt: now };
  await db.transaction(async (tx) => {
    await tx.insert(contentDocuments).values({ key, ...set }).onConflictDoUpdate({ target: contentDocuments.key, set });
    await tx.insert(contentVersions).values({ key, data, publishedBy: actor });
  });
}

export async function discardContentDraft(db: Database, key: string): Promise<void> {
  await db.update(contentDocuments).set({ draft: null, updatedAt: new Date() }).where(eq(contentDocuments.key, key));
}

/** Quita el documento del sitio. Las versiones publicadas se conservan. */
export async function deleteContentDocument(db: Database, key: string): Promise<void> {
  await db.delete(contentDocuments).where(eq(contentDocuments.key, key));
}

export function listContentVersions(db: Database, key: string, limit = 30) {
  return db.select().from(contentVersions).where(eq(contentVersions.key, key)).orderBy(desc(contentVersions.createdAt)).limit(limit);
}

export async function getContentVersion(db: Database, id: string) {
  const [row] = await db.select().from(contentVersions).where(eq(contentVersions.id, id));
  return row ?? null;
}

export async function insertContentMedia(db: Database, media: Omit<typeof contentMedia.$inferInsert, "id" | "createdAt">): Promise<string> {
  const [row] = await db.insert(contentMedia).values(media).returning({ id: contentMedia.id });
  return row!.id;
}

export function listContentMedia(db: Database, limit = 200) {
  const { id, width, height, name, createdAt } = contentMedia;
  return db.select({ id, width, height, name, createdAt }).from(contentMedia).orderBy(desc(createdAt)).limit(limit);
}

export async function getContentMedia(db: Database, id: string) {
  const [row] = await db.select().from(contentMedia).where(eq(contentMedia.id, id));
  return row ?? null;
}
