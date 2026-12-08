/*
 * Tipos de documento editables y su validación. Llaves:
 *   site            Menú, temas, franja de confianza y preguntas frecuentes
 *   page:<id>       Página armada con bloques (las de siempre y las nuevas, que viven en /p/<id>)
 *   product:<slug>  Textos y fotos de un producto
 *   legal:<slug>    Documento legal
 */
import { z } from "zod";
import { blockDefinitions, blockTypes, type Block } from "./blocks.ts";
import { objectSchema, type Field, type ImageValue } from "./fields.ts";

export const BUILTIN_PAGES = {
  inicio: { label: "Inicio", path: "/" },
  "para-matrimonios": { label: "Para matrimonios", path: "/para-matrimonios" },
  productos: { label: "Productos", path: "/productos" },
  iglesias: { label: "Para iglesias", path: "/iglesias" },
  filosofia: { label: "Nuestra filosofía", path: "/filosofia" },
  ayuda: { label: "Ayuda", path: "/ayuda" },
  contacto: { label: "Contacto", path: "/contacto" },
} as const;
export type BuiltinPage = keyof typeof BUILTIN_PAGES;

export const LEGAL_SLUGS = ["terminos-y-condiciones", "aviso-de-privacidad", "envios-y-recoleccion", "cambios-y-reembolsos"] as const;

export type PageContent = { title: string; description: string; blocks: Block[] };

const text = (key: string, label: string, help?: string): Field => ({ key, label, type: "text", help });
const area = (key: string, label: string, help?: string): Field => ({ key, label, type: "textarea", help });

const FAQ_CATEGORIES = [
  { value: "compra", label: "Compras" },
  { value: "pagos", label: "Pagos y facturas" },
  { value: "envios", label: "Envíos y recolección" },
  { value: "cambios", label: "Cambios y reembolsos" },
  { value: "grupos", label: "Iglesias y grupos" },
  { value: "producto", label: "Productos" },
];
const FAQ_FIELDS: Field[] = [text("question", "Pregunta"), area("answer", "Respuesta"), { key: "category", label: "Categoría", type: "select", options: FAQ_CATEGORIES }];

export const siteFields: Field[] = [
  { key: "nav", label: "Menú principal", type: "list", itemLabel: "Opción", max: 8, fields: [text("label", "Texto"), { key: "href", label: "Destino", type: "link" }] },
  area("footerText", "Frase del pie de página"),
  { key: "territories", label: "Temas", type: "list", itemLabel: "Tema", max: 6, fields: [{ key: "id", label: "Tema", type: "select", options: ["conversacion", "conexion", "intimidad", "disfrute", "conocimiento", "fe"].map((value) => ({ value, label: value })) }, text("title", "Nombre"), text("body", "Frase")] },
  { key: "trust", label: "Franja de confianza", type: "list", itemLabel: "Punto", max: 4, fields: [{ key: "key", label: "Icono", type: "select", options: [{ value: "truck", label: "Camión" }, { value: "pin", label: "Ubicación" }, { value: "lock", label: "Candado" }, { value: "chat", label: "Mensaje" }] }, text("title", "Título"), text("body", "Texto")] },
  { key: "faqs", label: "Preguntas frecuentes", type: "list", itemLabel: "Pregunta", max: 80, fields: [text("id", "Identificador", "Déjalo igual en las que ya existen."), ...FAQ_FIELDS] },
];

export const productFields: Field[] = [
  text("tagline", "Frase corta"),
  { key: "image", label: "Foto principal", type: "image" },
  { key: "gallery", label: "Galería", type: "list", itemLabel: "Foto", max: 12, fields: [{ key: "photo", label: "Foto", type: "image" }] },
  { key: "description", label: "Descripción (un párrafo por línea)", type: "lines" },
  { key: "includes", label: "Qué incluye (uno por línea)", type: "lines" },
  { key: "howToPlay", label: "Cómo se juega", type: "list", itemLabel: "Paso", fields: [text("title", "Título"), area("body", "Texto")] },
  { key: "faqs", label: "Preguntas del producto", type: "list", itemLabel: "Pregunta", fields: [text("id", "Identificador"), ...FAQ_FIELDS] },
  text("seoTitle", "Título en Google"),
  area("seoDescription", "Descripción en Google"),
];

const sectionFields: Field[] = [text("title", "Título"), { key: "paragraphs", label: "Párrafos (uno por línea)", type: "lines", max: 80 }];
export const legalFields: Field[] = [
  text("shortTitle", "Nombre en el menú"),
  { key: "title", label: "Título (una línea por renglón)", type: "lines", max: 4 },
  text("updated", "Fecha de actualización"),
  { key: "facts", label: "Datos fijos", type: "list", itemLabel: "Dato", fields: [text("label", "Nombre"), text("value", "Valor")] },
  { key: "intro", label: "Introducción (un párrafo por línea)", type: "lines" },
  { key: "sections", label: "Secciones", type: "list", itemLabel: "Sección", fields: sectionFields },
  { key: "appendix", label: "Anexo", type: "list", itemLabel: "Anexo", max: 1, fields: sectionFields },
];

export type SiteContent = {
  nav: { label: string; href: string }[];
  footerText: string;
  territories: { id: "conversacion" | "conexion" | "intimidad" | "disfrute" | "conocimiento" | "fe"; title: string; body: string }[];
  trust: { key: "truck" | "pin" | "lock" | "chat"; title: string; body: string }[];
  faqs: { id: string; category: "compra" | "pagos" | "envios" | "cambios" | "grupos" | "producto"; question: string; answer: string }[];
};

export type ProductDoc = {
  tagline: string;
  image: ImageValue;
  gallery: { photo: ImageValue }[];
  description: string[];
  includes: string[];
  howToPlay: { title: string; body: string }[];
  faqs: SiteContent["faqs"];
  seoTitle: string;
  seoDescription: string;
};

export type LegalDoc = {
  shortTitle: string;
  title: string[];
  updated: string;
  facts: { label: string; value: string }[];
  intro: string[];
  sections: { title: string; paragraphs: string[] }[];
  appendix: { title: string; paragraphs: string[] }[];
};

const blockSchema = z
  .object({ id: z.string().min(1).max(60), type: z.enum(blockTypes as [string, ...string[]]), hidden: z.boolean().optional(), data: z.record(z.string(), z.unknown()) })
  .transform((block, ctx) => {
    const type = block.type as Block["type"];
    const data = objectSchema(blockDefinitions[type].fields).safeParse(block.data);
    if (!data.success) {
      ctx.addIssue({ code: "custom", message: `${blockDefinitions[type].label}: ${data.error.issues[0]?.message}` });
      return z.NEVER;
    }
    return { ...block, type, data: data.data };
  });

const pageSchema = z.object({ title: z.string().trim().min(1, "La página necesita un nombre.").max(120), description: z.string().max(400), blocks: z.array(blockSchema).max(40, "Demasiados bloques.") });

export const PAGE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function schemaFor(key: string): z.ZodType | null {
  if (key === "site") return objectSchema(siteFields);
  const [kind, id = ""] = key.split(":");
  if (!PAGE_ID.test(id) || id.length > 80) return null;
  if (kind === "page") return pageSchema;
  if (kind === "product") return objectSchema(productFields);
  if (kind === "legal") return (LEGAL_SLUGS as readonly string[]).includes(id) ? objectSchema(legalFields) : null;
  return null;
}
