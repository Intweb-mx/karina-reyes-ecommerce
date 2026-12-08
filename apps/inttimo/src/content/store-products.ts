/*
 * Contenido editorial de los productos de la TIENDA, por `slug` de store_products. La base guarda solo lo comercial
 * (precio, estado, inventario, máximo por pedido); textos e imágenes viven aquí.
 *
 * ESTADO: PENDIENTE DE APROBACIÓN de Karina.
 * - Textos de UNO+UNO salen de content/products.ts (los de la preventa).
 * - "Cómo se juega" se copió del simulador del frontend (src/lib/store/mock.ts): confirmar el texto con Karina.
 * - Fotos: fotografía de producto del cliente en public/images/tienda/ (paquetes y PDF 2026-11-16; caja de UNO+UNO
 *   2026-12-08, original en docs/assets/originales/tienda/). La tienda no usa los renders de IA de la preventa.
 * Un producto publicado sin entrada aquí no aparece en el catálogo ni se puede comprar.
 */
import type { Faq, ProductImage } from "../lib/store/contract.ts";
import { getProductContent } from "./products.ts";
import { faqs } from "./store.ts";

export type StoreProductContent = {
  tagline: string;
  image: ProductImage;
  gallery: ProductImage[];
  description: string[];
  includes: string[];
  howToPlay: { title: string; body: string }[];
  faqs: Faq[];
  seo: { title: string; description: string };
};

const uno = getProductContent("uno-mas-uno")!;

/** Fotografía de producto sobre fondo blanco (public/images/tienda/): se muestra completa, sin recortar. */
const packshot = (file: string, width: number, height: number, alt: string): ProductImage => ({ src: `/images/tienda/${file}`, width, height, alt, fit: "contain" });

/** Foto real de la caja de UNO+UNO; también la usan los encabezados de las páginas de la tienda. */
export const unoMasUnoPhoto = packshot("inttimo-uno-mas-uno-caja.webp", 850, 822, "Caja de UNO+UNO azul marino con el logotipo dorado y el patrón de colores en la base");
const duoPhoto = packshot("inttimo-uno-mas-uno-duo.webp", 864, 864, "Dos cajas de UNO+UNO");
const pack6Photo = packshot("inttimo-uno-mas-uno-paquete-6.webp", 864, 835, "Seis cajas de UNO+UNO apiladas en pirámide junto a tarjetas del juego");
const pack10Photo = packshot("inttimo-uno-mas-uno-paquete-10.webp", 864, 835, "Diez cajas de UNO+UNO apiladas en pirámide junto a tarjetas del juego");

/** Fotografía real para las páginas editoriales de la tienda (sustituye a los renders de IA de la preventa). */
export const storePhotos = { box: unoMasUnoPhoto, duo: duoPhoto, pack6: pack6Photo, pack10: pack10Photo } as const;
const UNO_FAQ_IDS = ["envios-mexico", "recoleccion", "devoluciones", "para-quien"];

const PRODUCTS: Record<string, StoreProductContent> = {
  "uno-mas-uno": {
    tagline: uno.tagline,
    image: { ...unoMasUnoPhoto },
    gallery: [{ ...unoMasUnoPhoto }],
    description: uno.intro,
    includes: uno.includes?.items ?? [],
    howToPlay: [
      { title: "Elijan una categoría", body: "Según el momento y lo que quieran cultivar." },
      { title: "Saquen una tarjeta", body: "Una pregunta a la vez, sin prisa." },
      { title: "Respondan y escuchen", body: "Lo importante pasa en la conversación." },
      { title: "Conecten más allá", body: "Lleven lo que descubran a su vida diaria." },
    ],
    faqs: UNO_FAQ_IDS.flatMap((id) => faqs.filter((faq) => faq.id === id)),
    seo: { title: "UNO+UNO · Conversaciones que nos acercan", description: uno.intro[1] ?? uno.tagline },
  },
};

/**
 * Paquetes de UNO+UNO (dúo, 6 y 10). Precio, envío gratis e inventario vienen de la base (docs/store/catalogo.json);
 * aquí solo el texto. Foto principal: la del paquete; después, las de UNO+UNO. Textos PENDIENTES DE APROBACIÓN.
 */
function unoPack(units: number, tagline: string, extra: string, photo: ProductImage): StoreProductContent {
  const base = PRODUCTS["uno-mas-uno"]!;
  return {
    ...base,
    tagline,
    gallery: [photo, ...base.gallery].map((image) => ({ ...image })),
    image: { ...photo },
    description: [`${units} juegos UNO+UNO completos, cada uno con sus 164 tarjetas.`, extra, ...uno.intro.slice(1)],
    includes: [`${units} juegos UNO+UNO`, ...base.includes.map((item) => `${item} (en cada juego)`)],
    seo: { title: `UNO+UNO · ${tagline}`, description: `${units} juegos UNO+UNO. ${extra}` },
  };
}

PRODUCTS["uno-mas-uno-duo"] = unoPack(2, "Pack dúo", "Uno para ustedes y otro para regalar.", duoPhoto);
PRODUCTS["uno-mas-uno-paquete-6"] = unoPack(6, "Paquete de 6", "Pensado para iglesias, ministerios y grupos de matrimonios.", pack6Photo);
PRODUCTS["uno-mas-uno-paquete-10"] = unoPack(10, "Paquete de 10", "Pensado para iglesias, ministerios, retiros y grupos de matrimonios.", pack10Photo);

/**
 * Guía digital «Después de la pregunta» (el mismo PDF del bonus de preventa), a la venta como complemento de UNO+UNO o
 * sola. Se entrega con un enlace de descarga de un solo uso. Texto basado en el del bonus: PENDIENTE DE APROBACIÓN.
 */
const guidePhoto = packshot("inttimo-despues-de-la-pregunta-pdf.webp", 807, 1134, "Tableta con la portada de la guía «Después de la pregunta»");
PRODUCTS["despues-de-la-pregunta"] = {
  tagline: "Guía digital para seguir conversando",
  image: { ...guidePhoto },
  gallery: [{ ...guidePhoto }],
  description: [
    "«Después de la pregunta» es una guía digital de preguntas complementarias para seguir conversando juntos, más allá de las tarjetas.",
    "Es el complemento de UNO+UNO: úsenla después de jugar o en cualquier momento en que quieran ir un poco más profundo.",
  ],
  includes: ["Guía en PDF «Después de la pregunta»", "Enlace de descarga por correo al confirmar tu pago", "Para leer en el teléfono o imprimir"],
  howToPlay: [
    { title: "Compra la guía", body: "Sola o junto con tu UNO+UNO." },
    { title: "Revisa tu correo", body: "Al confirmar tu pago te llega el enlace de descarga." },
    { title: "Descárgala una vez", body: "El enlace sirve una sola vez: guarda el archivo en tu dispositivo." },
    { title: "Sigan conversando", body: "Úsenla después de jugar o cuando quieran ir más profundo." },
  ],
  faqs: [
    {
      id: "pdf-descarga",
      category: "producto",
      question: "¿Cómo recibo la guía?",
      answer: "Al confirmar tu pago te enviamos a tu correo un enlace de descarga. El enlace sirve una sola vez: ábrelo cuando estés listo para guardar el archivo.",
    },
    {
      id: "pdf-perdido",
      category: "producto",
      question: "¿Qué hago si perdí el archivo o la descarga falló?",
      answer: "Escríbenos por WhatsApp o correo con tu número de pedido y te enviamos un enlace nuevo al correo de tu compra.",
    },
    {
      id: "pdf-envio",
      category: "producto",
      question: "¿Tiene costo de envío?",
      answer: "No. Es un producto digital: si compras solo la guía, no necesitas dirección ni envío.",
    },
  ],
  seo: { title: "Después de la pregunta · Guía digital de UNO+UNO", description: "Guía digital en PDF con preguntas complementarias para seguir conversando juntos. Complemento de UNO+UNO." },
};

export function getStoreProductContent(slug: string): StoreProductContent | null {
  return PRODUCTS[slug] ?? null;
}
