"use client";

import { useEffect, useState } from "react";
import { PageBlocks } from "@/components/content/PageBlocks";
import { LegalPage } from "@/components/legal/LegalPage";
import { StoreFrame } from "@/components/store/layout/StoreFrame";
import { ProductView } from "@/components/store/ProductView";
import { blockDefinitions } from "@/lib/content/blocks";
import type { LegalDoc, PageContent, ProductDoc, SiteContent } from "@/lib/content/documents";
import { toLegalDocument } from "@/lib/content/legal";
import type { ProductDetail, ProductImage, ProductSummary } from "@/lib/store/contract";

const NO_PHOTO: ProductImage = { src: "/icon.png", width: 512, height: 512, alt: "" };
const photo = (image: ProductImage) => (image.src ? image : NO_PHOTO);

export function Preview({ documentKey, site, products, product }: { documentKey: string; site: SiteContent; products: ProductSummary[]; product: ProductDetail | null }) {
  const [data, setData] = useState<unknown>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== "preview") return;
      setData(event.data.data);
      if (event.data.selected !== undefined) setSelected(event.data.selected);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (selected) document.getElementById(`bloque-${selected}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selected]);

  if (!data) return <p className="p-8 text-sm text-muted">Cargando vista previa…</p>;

  const [kind, id = ""] = documentKey.split(":");
  const siteData = documentKey === "site" ? (data as SiteContent) : site;
  let body;
  if (kind === "legal") body = <LegalPage doc={toLegalDocument(id, data as LegalDoc)} />;
  else if (kind === "product") {
    const doc = data as ProductDoc;
    const image = photo(doc.image);
    const base: ProductDetail = product ?? { id, slug: id, sku: null, name: id, tagline: "", type: "physical", status: "coming_soon", price: null, compareAtPrice: null, image, territories: [], availableUnits: null, freeShipping: false, description: [], gallery: [], includes: [], howToPlay: [], faqs: [], maxQuantityPerOrder: 1, related: [], seo: { title: "", description: "" } };
    const gallery = doc.gallery.map((item) => item.photo).filter((item) => item.src);
    body = <ProductView trust={siteData.trust} product={{ ...base, tagline: doc.tagline, image, gallery: gallery.length ? gallery : [image], description: doc.description, includes: doc.includes, howToPlay: doc.howToPlay, faqs: doc.faqs }} />;
  } else {
    // En "Ajustes del sitio" se muestra una página de ejemplo con los temas, la confianza y las preguntas.
    const blocks: PageContent["blocks"] =
      documentKey === "site"
        ? [
            { id: "t", type: "territories", data: { title: "Temas", eyebrow: "", body: "", linked: false } },
            { id: "c", type: "trust", data: {} },
            { id: "f", type: "help", data: { asideTitle: "Contacto", asideBody: "" } },
          ]
        : (data as PageContent).blocks;
    body = (
      <PageBlocks
        blocks={blocks}
        site={siteData}
        products={products}
        wrap={
          documentKey === "site"
            ? undefined
            : (block, view) => (
                <div id={`bloque-${block.id}`} className={`relative ${block.hidden ? "opacity-30" : ""}`}>
                  {view}
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(block.id);
                      window.parent.postMessage({ type: "select", id: block.id }, window.location.origin);
                    }}
                    aria-label={`Editar ${blockDefinitions[block.type].label}`}
                    className={`absolute inset-0 z-30 min-h-12 cursor-pointer border-2 transition-colors ${selected === block.id ? "border-bronze" : "border-transparent hover:border-bronze/60 hover:bg-bronze/5"}`}
                  >
                    <span className="absolute top-2 left-2 bg-ink px-2 py-1 text-xs text-on-ink">
                      {blockDefinitions[block.type].label}
                      {block.hidden ? " (oculto)" : ""}
                    </span>
                  </button>
                </div>
              )
        }
      />
    );
  }
  // Dentro de la vista previa los enlaces no navegan.
  return (
    <div onClickCapture={(event) => (event.target as HTMLElement).closest("a") && event.preventDefault()}>
      <StoreFrame site={siteData}>{body}</StoreFrame>
    </div>
  );
}
