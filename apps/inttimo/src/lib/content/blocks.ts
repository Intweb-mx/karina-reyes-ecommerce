/* Bloques con los que se arman las páginas. Cada uno ya está diseñado: el panel solo cambia contenido y orden. */
import type { Field } from "./fields.ts";

const text = (key: string, label: string, help?: string): Field => ({ key, label, type: "text", help });
const area = (key: string, label: string, help?: string): Field => ({ key, label, type: "textarea", help });
const link = (key: string, label: string): Field => ({ key, label, type: "link" });
const image = (key: string, label = "Foto"): Field => ({ key, label, type: "image" });

const HEADING: Field[] = [text("eyebrow", "Antetítulo"), text("title", "Título"), area("body", "Texto")];
const TITLE_HELP = "Pon *asteriscos* alrededor de las palabras que quieras en cursiva.";

export type BlockType = "hero" | "territories" | "territorySections" | "featured" | "products" | "cards" | "statements" | "split" | "text" | "image" | "cta" | "trust" | "help" | "contact" | "church";
export type Block = { id: string; type: BlockType; hidden?: boolean; data: Record<string, unknown> };

export const blockDefinitions: Record<BlockType, { label: string; help: string; fields: Field[] }> = {
  hero: {
    label: "Portada",
    help: "Encabezado grande con foto y botones.",
    fields: [
      text("eyebrow", "Antetítulo"),
      text("title", "Título", TITLE_HELP),
      area("body", "Texto"),
      image("image"),
      { key: "tone", label: "Estilo", type: "select", options: [{ value: "dark", label: "Oscuro" }, { value: "light", label: "Claro" }] },
      { key: "size", label: "Altura", type: "select", options: [{ value: "md", label: "Mediana" }, { value: "lg", label: "Grande" }, { value: "sm", label: "Compacta" }] },
      text("primaryLabel", "Botón principal: texto"),
      link("primaryHref", "Botón principal: destino"),
      text("secondaryLabel", "Segundo botón: texto"),
      link("secondaryHref", "Segundo botón: destino"),
    ],
  },
  territories: { label: "Temas (iconos)", help: "Los seis temas. Sus textos se editan en Ajustes del sitio.", fields: [...HEADING, { key: "linked", label: "Cada tema lleva a Para matrimonios", type: "boolean" }] },
  territorySections: { label: "Productos por tema", help: "Una sección por tema con sus productos.", fields: [text("emptyText", "Texto cuando un tema no tiene productos")] },
  featured: {
    label: "Producto destacado",
    help: "Un producto grande con foto y precio.",
    fields: [text("eyebrow", "Antetítulo"), text("productSlug", "Producto (su dirección, p. ej. uno-mas-uno)"), area("body", "Texto (vacío = el del producto)"), image("image", "Foto (vacía = la del producto)")],
  },
  products: {
    label: "Lista de productos",
    help: "Tarjetas con precio y botón de compra.",
    fields: [...HEADING, { key: "slugs", label: "Solo estos productos (uno por línea; vacío = todos)", type: "lines" }, text("comingTitle", "Tarjeta extra: título (opcional)"), area("comingBody", "Tarjeta extra: texto")],
  },
  cards: {
    label: "Tarjetas",
    help: "Rejilla de ideas cortas.",
    fields: [...HEADING, { key: "items", label: "Tarjetas", type: "list", itemLabel: "Tarjeta", fields: [text("title", "Título"), area("body", "Texto")] }],
  },
  statements: {
    label: "Frases grandes",
    help: "Dos o más frases destacadas, como misión y visión.",
    fields: [{ key: "items", label: "Frases", type: "list", itemLabel: "Frase", max: 6, fields: [text("eyebrow", "Antetítulo"), area("body", "Frase")] }],
  },
  split: {
    label: "Foto y texto",
    help: "Foto a un lado y texto al otro.",
    fields: [
      ...HEADING,
      { key: "bullets", label: "Puntos (uno por línea)", type: "lines" },
      image("image"),
      { key: "side", label: "Foto a la", type: "select", options: [{ value: "right", label: "Derecha" }, { value: "left", label: "Izquierda" }] },
      text("buttonLabel", "Botón: texto"),
      link("buttonHref", "Botón: destino"),
    ],
  },
  text: {
    label: "Texto",
    help: "Título y párrafos centrados.",
    fields: [text("eyebrow", "Antetítulo"), text("title", "Título"), { key: "body", label: "Texto (deja una línea en blanco entre párrafos)", type: "paragraphs" }, text("buttonLabel", "Botón: texto"), link("buttonHref", "Botón: destino")],
  },
  image: { label: "Foto", help: "Una foto a lo ancho.", fields: [image("image"), text("caption", "Pie de foto")] },
  cta: { label: "Llamado a la acción", help: "Franja con título y botón.", fields: [text("title", "Título"), area("body", "Texto"), text("buttonLabel", "Botón: texto"), link("buttonHref", "Botón: destino")] },
  trust: { label: "Franja de confianza", help: "Envíos, pago seguro, etc. Se edita en Ajustes del sitio.", fields: [] },
  help: { label: "Preguntas frecuentes", help: "Buscador de preguntas, contacto y políticas. Las preguntas se editan en Ajustes del sitio.", fields: [text("asideTitle", "Recuadro: título"), area("asideBody", "Recuadro: texto")] },
  contact: { label: "Contacto", help: "Canales de atención y preguntas rápidas.", fields: [text("title", "Título"), area("body", "Texto")] },
  church: {
    label: "Cotización para iglesias",
    help: "Explicación, puntos y canales para pedir cotización.",
    fields: [...HEADING, { key: "bullets", label: "Puntos (uno por línea)", type: "lines" }, text("formTitle", "Recuadro: título"), area("formBody", "Recuadro: texto")],
  },
};

export const blockTypes = Object.keys(blockDefinitions) as BlockType[];
