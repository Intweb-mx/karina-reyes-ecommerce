import { customType, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "./columns.ts";

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => new Uint8Array(value),
});

/** Contenido editable del sitio (páginas, ajustes, fichas de producto, legales). `published` es lo que ve el público. */
export const contentDocuments = pgTable("content_documents", {
  key: text().primaryKey(),
  draft: jsonb().$type<unknown>(),
  published: jsonb().$type<unknown>(),
  publishedAt: timestamp({ withTimezone: true }),
  updatedBy: text().notNull(),
  updatedAt: updatedAt(),
});

/** Historial append-only de todo lo publicado. */
export const contentVersions = pgTable(
  "content_versions",
  {
    id: uuid().primaryKey().defaultRandom(),
    key: text().notNull(),
    data: jsonb().$type<unknown>().notNull(),
    publishedBy: text().notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("content_versions_key_idx").on(table.key, table.createdAt)],
);

/** Fotos subidas desde el panel (ya reducidas en el navegador). Se sirven en /media/[id]. */
export const contentMedia = pgTable("content_media", {
  id: uuid().primaryKey().defaultRandom(),
  data: bytea().notNull(),
  contentType: text().notNull(),
  width: integer().notNull(),
  height: integer().notNull(),
  name: text().notNull(),
  createdBy: text().notNull(),
  createdAt: createdAt(),
});
