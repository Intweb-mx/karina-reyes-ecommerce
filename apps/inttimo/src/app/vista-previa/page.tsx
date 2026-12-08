import type { Metadata } from "next";
import { Preview } from "@/components/content/editor/Preview";
import { getStoreApi } from "@/lib/store/api";
import type { ProductDetail } from "@/lib/store/contract";
import { requireAdmin } from "@/server/auth/admin";
import { getSite } from "@/server/content/read";

export const metadata: Metadata = { title: "Vista previa", robots: { index: false, follow: false } };

/** Se muestra dentro del editor; recibe el borrador por mensajes y lo pinta con los mismos componentes del sitio. */
export default async function PreviewPage({ searchParams }: PageProps<"/vista-previa">) {
  await requireAdmin();
  const key = String((await searchParams).key ?? "");
  const api = getStoreApi();
  const [site, catalog] = await Promise.all([getSite(), api.catalog()]);
  let product: ProductDetail | null = null;
  if (key.startsWith("product:")) {
    const result = await api.product(key.slice("product:".length));
    product = result.ok ? result.data : null;
  }
  return <Preview documentKey={key} site={site} products={catalog.ok ? catalog.data.products : []} product={product} />;
}
