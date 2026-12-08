import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStoreApi } from "@/lib/store/api";
import { getPage, getSite } from "@/server/content/read";
import { PageBlocks } from "./PageBlocks";

export async function contentMetadata(id: string): Promise<Metadata> {
  const page = await getPage(id);
  return page ? { title: page.title, description: page.description || undefined } : {};
}

export async function ContentPage({ id }: { id: string }) {
  const [page, site, catalog] = await Promise.all([getPage(id), getSite(), getStoreApi().catalog()]);
  if (!page) notFound();
  return <PageBlocks blocks={page.blocks} site={site} products={catalog.ok ? catalog.data.products : []} />;
}
