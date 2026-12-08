import { listContentDocuments, type Executor } from "@inttimo/database";
import { getStoreProductContent, type StoreProductContent } from "../../content/store-products.ts";
import { docToProduct } from "../../lib/content/defaults.ts";
import type { ProductDoc } from "../../lib/content/documents.ts";

/** Textos y fotos de cada producto: lo publicado desde el panel o, si no hay, lo del código. */
export async function productContentLookup(db: Executor): Promise<(slug: string) => StoreProductContent | null> {
  const rows = await listContentDocuments(db, "product:");
  const published = new Map(rows.flatMap((row) => (row.published ? [[row.key.slice("product:".length), docToProduct(row.published as ProductDoc)] as const] : [])));
  return (slug) => {
    const content = published.get(slug);
    // Sin foto principal no se puede vender: se ignora y rige lo del código.
    return content?.image.src ? content : getStoreProductContent(slug);
  };
}
