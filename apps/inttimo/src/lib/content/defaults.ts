/* Contenido inicial: lo que el sitio ya decía en el código. Rige mientras no se publique algo desde el panel. */
import { getLegalDocument } from "../../content/legal/index.ts";
import { getProductContent } from "../../content/products.ts";
import { getStoreProductContent, unoMasUnoPhoto, type StoreProductContent } from "../../content/store-products.ts";
import { brand, churches, faqs, nav, philosophy, territories, trustPoints } from "../../content/store.ts";
import type { Block, BlockType } from "./blocks.ts";
import { blockDefinitions } from "./blocks.ts";
import type { BuiltinPage, LegalDoc, PageContent, ProductDoc, SiteContent } from "./documents.ts";
import { emptyImage, emptyObject, type ImageValue } from "./fields.ts";

export const defaultSite = (): SiteContent => ({
  nav: nav.map((item) => ({ ...item })),
  footerText: "Herramientas para matrimonios que quieren seguir cultivando lo que pasa entre ellos.",
  territories: territories.map((item) => ({ ...item })),
  trust: trustPoints.map((item) => ({ ...item })),
  faqs: faqs.map((item) => ({ ...item })),
});

function page(id: BuiltinPage, title: string, blocks: [BlockType, Record<string, unknown>][]): PageContent {
  return {
    title,
    description: "",
    blocks: blocks.map(([type, data], index): Block => ({ id: `${id}-${index}`, type, data: { ...emptyObject(blockDefinitions[type].fields), ...data } })),
  };
}

export function defaultPage(id: BuiltinPage): PageContent {
  const uno = getProductContent("uno-mas-uno")!;
  const hero = { ...uno.hero } as ImageValue;
  const bonus = { ...(uno.bonus?.image ?? emptyImage()) } as ImageValue;
  switch (id) {
    case "inicio":
      return page(id, "Inicio", [
        ["hero", { eyebrow: "inttimo", title: "El matrimonio se *cultiva*.", body: brand.promise, image: hero, size: "lg", primaryLabel: "Explora cómo", primaryHref: "/para-matrimonios", secondaryLabel: "Ir a la tienda", secondaryHref: "/productos" }],
        ["territories", { eyebrow: "Explora por temas", title: "¿Qué quieren cultivar juntos?", body: "Encuentren herramientas para cada etapa de su historia.", linked: true }],
        ["featured", { eyebrow: "Nuestro primer juego", productSlug: "uno-mas-uno", image: { ...(uno.includes?.image ?? emptyImage()) } }],
        ["trust", {}],
        ["cta", { title: "Una compra con propósito", buttonLabel: "Ir a la tienda", buttonHref: "/productos" }],
      ]);
    case "para-matrimonios":
      return page(id, "Para matrimonios", [
        ["hero", { eyebrow: "Para matrimonios", title: "Herramientas para una vida *más conectada*.", body: "Cada matrimonio es único. Aquí encontrarán herramientas que los acompañan en cada etapa para cultivar lo que más importa: lo que pasa entre ustedes.", image: bonus }],
        ["territories", { eyebrow: "Explora por temas", title: "¿Qué quieren cultivar juntos?" }],
        ["territorySections", { emptyText: "Nuevas herramientas para este tema llegarán pronto." }],
        ["trust", {}],
        ["cta", { title: "Conoce todo lo que tenemos", buttonLabel: "Ver todos los productos", buttonHref: "/productos" }],
      ]);
    case "productos":
      return page(id, "Productos", [
        ["hero", { eyebrow: "Tienda", title: "Herramientas para cultivar su matrimonio.", body: "Hoy UNO+UNO; pronto, nuevas herramientas físicas y digitales para cada etapa.", image: { ...unoMasUnoPhoto }, tone: "light", size: "sm" }],
        ["products", { eyebrow: "Catálogo", title: "Todos los productos", comingTitle: "Próximamente", comingBody: "Nuevas herramientas para cada etapa de su matrimonio." }],
        ["trust", {}],
      ]);
    case "iglesias":
      return page(id, "Para iglesias y ministerios", [
        ["hero", { eyebrow: "Para iglesias y ministerios", title: "Matrimonios más fuertes, *comunidades más sólidas*.", body: "Herramientas prácticas para acompañar, formar y fortalecer matrimonios en tu iglesia, ministerio o retiro.", image: hero, primaryLabel: "Solicitar cotización", primaryHref: "#cotizacion" }],
        ["cards", { eyebrow: "Para cada contexto", title: "Una herramienta simple, con un gran impacto.", items: churches.uses.map((use) => ({ ...use })) }],
        ["products", { eyebrow: "Paquetes", title: "Compra directa para tu comunidad.", body: "Juegos UNO+UNO completos en un solo pedido. ¿Necesitas otra cantidad? Pide una cotización.", slugs: ["uno-mas-uno-paquete-6", "uno-mas-uno-paquete-10"] }],
        ["church", { eyebrow: "Opciones para tu ministerio", title: "Paquetes que se adaptan a tu visión.", body: "Preparamos una propuesta según el tamaño de tu comunidad y el uso que le darán. Cuéntanos tu proyecto y te respondemos en hasta 24 horas hábiles.", bullets: ["Atención personalizada para tu iglesia o ministerio", "Propuesta según cantidad y tipo de evento", "Entrega a todo México o recolección en Chihuahua"], formTitle: "Cuéntanos tu proyecto", formBody: "Escríbenos con el nombre de tu iglesia o ministerio, la cantidad aproximada y el uso que le darán. Te respondemos con una propuesta." }],
      ]);
    case "filosofia":
      return page(id, "Nuestra filosofía", [
        ["hero", { eyebrow: "Nuestra filosofía", title: philosophy.title, body: philosophy.intro, image: bonus }],
        ["cards", { eyebrow: "Nuestra convicción", title: "El matrimonio importa.", items: philosophy.convictions.map((item) => ({ ...item })) }],
        ["statements", { items: [{ eyebrow: "Nuestra misión", body: philosophy.mission }, { eyebrow: "Nuestra visión", body: philosophy.vision }] }],
        ["text", { eyebrow: "La historia detrás de inttimo", title: "Karina Jáquez, fundadora y creadora.", buttonLabel: "Conoce nuestras herramientas", buttonHref: "/productos" }],
      ]);
    case "ayuda":
      return page(id, "Ayuda y preguntas frecuentes", [
        ["hero", { eyebrow: "Ayuda y soporte", title: "Estamos aquí para *ayudarte*.", body: "Encuentra respuestas a las preguntas más comunes sobre compras, envíos, recolección y cambios.", tone: "light", size: "sm" }],
        ["help", { asideTitle: "¿No encuentras lo que buscas?", asideBody: "Escríbenos y con gusto te ayudamos." }],
      ]);
    case "contacto":
      return page(id, "Contacto", [
        ["hero", { eyebrow: "Contacto", title: "Hablemos. *Estamos para ti.*", body: "Si tienes alguna pregunta, duda o necesitas apoyo, nuestro equipo está listo para ayudarte.", tone: "light", size: "sm" }],
        ["contact", { title: "Escríbenos directo", body: "Por WhatsApp o correo te respondemos a la brevedad." }],
      ]);
  }
}

export const productToDoc = (content: StoreProductContent): ProductDoc => ({
  tagline: content.tagline,
  image: { ...content.image },
  gallery: content.gallery.map((photo) => ({ photo: { ...photo } })),
  description: [...content.description],
  includes: [...content.includes],
  howToPlay: content.howToPlay.map((step) => ({ ...step })),
  faqs: content.faqs.map((faq) => ({ ...faq })),
  seoTitle: content.seo.title,
  seoDescription: content.seo.description,
});

export const docToProduct = (doc: ProductDoc): StoreProductContent => ({
  tagline: doc.tagline,
  image: doc.image,
  gallery: [...(doc.gallery.length ? doc.gallery.map((item) => item.photo) : [doc.image])].filter((photo) => photo.src),
  description: doc.description.filter(Boolean),
  includes: doc.includes.filter(Boolean),
  howToPlay: doc.howToPlay,
  faqs: doc.faqs,
  seo: { title: doc.seoTitle, description: doc.seoDescription },
});

export function defaultProduct(slug: string): ProductDoc | null {
  const content = getStoreProductContent(slug);
  return content ? productToDoc(content) : null;
}

export function defaultLegal(slug: string): LegalDoc | null {
  const doc = getLegalDocument(slug);
  if (!doc) return null;
  return {
    shortTitle: doc.shortTitle,
    title: [...doc.title],
    updated: doc.updated,
    facts: (doc.facts ?? []).map((fact) => ({ ...fact })),
    intro: [...doc.intro],
    sections: doc.sections.map((section) => ({ title: section.title, paragraphs: [...section.paragraphs] })),
    appendix: doc.appendix ? [{ title: doc.appendix.title, paragraphs: [...doc.appendix.paragraphs] }] : [],
  };
}
