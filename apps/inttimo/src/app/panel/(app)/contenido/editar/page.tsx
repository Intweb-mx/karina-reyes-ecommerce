import { getStoreProductBySlug } from "@inttimo/database";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editor } from "@/components/content/editor/Editor";
import { getLegalDocument } from "@/content/legal";
import { schemaFor } from "@/lib/content/documents";
import { listPages } from "@/server/content/service";
import { getDb } from "@/server/presale/runtime";

export const metadata: Metadata = { title: "Editar contenido" };

export default async function EditContentPage({ searchParams }: PageProps<"/panel/contenido/editar">) {
  const key = String((await searchParams).key ?? "");
  if (!schemaFor(key)) notFound();
  const [kind, id = ""] = key.split(":");
  const title =
    key === "site" ? "Menú, temas y preguntas"
    : kind === "legal" ? getLegalDocument(id)!.shortTitle
    : kind === "product" ? (await getStoreProductBySlug(getDb(), id))?.name
    : (await listPages(getDb())).find((page) => page.id === id)?.title;
  if (!title) notFound();
  return <Editor key={key} documentKey={key} title={title} />;
}
