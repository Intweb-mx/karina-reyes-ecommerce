import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/store/ProductView";
import { getStoreApi } from "@/lib/store/api";
import { getSite } from "@/server/content/read";

async function load(slug: string) {
  const result = await getStoreApi().product(slug);
  if (!result.ok) notFound();
  return result.data;
}

export async function generateMetadata({ params }: PageProps<"/productos/[slug]">): Promise<Metadata> {
  const product = await load((await params).slug);
  return { title: product.seo.title, description: product.seo.description };
}

export default async function ProductPage({ params }: PageProps<"/productos/[slug]">) {
  const [product, site] = await Promise.all([load((await params).slug), getSite()]);
  return <ProductView product={product} trust={site.trust} />;
}
