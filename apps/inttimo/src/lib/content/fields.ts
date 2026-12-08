/*
 * Motor de campos del editor de contenido. Una sola definición produce el formulario del panel, la validación del
 * servidor y los valores vacíos. Todo es texto plano (React lo escapa): no se guarda HTML.
 */
import { z } from "zod";

export type ImageValue = { src: string; width: number; height: number; alt: string; fit?: "contain"; placeholder?: boolean };

export type Field = { key: string; label: string; help?: string } & (
  | { type: "text" | "textarea" | "paragraphs" | "link" | "boolean" }
  | { type: "image" }
  | { type: "select"; options: { value: string; label: string }[] }
  | { type: "list"; itemLabel: string; fields: Field[]; max?: number }
  | { type: "lines"; max?: number }
);

/** Enlaces permitidos: rutas del sitio, anclas, https, correo o teléfono. Nunca `javascript:` ni `//otro-sitio`. */
export const isSafeLink = (value: string) => value === "" || /^(\/(?![/\\])|#|https:\/\/|mailto:|tel:)[^\s]*$/.test(value);
export const isSafeImageSrc = (value: string) => value === "" || /^\/(images\/[\w\-./]+|media\/[0-9a-f-]{36})$/.test(value) && !value.includes("..");

const SHORT = 400;
const LONG = 8_000;

const imageSchema = z.object({
  src: z.string().refine(isSafeImageSrc, "Elige una foto de la galería."),
  width: z.number().int().min(0).max(10_000),
  height: z.number().int().min(0).max(10_000),
  alt: z.string().max(SHORT),
  fit: z.literal("contain").optional(),
  placeholder: z.boolean().optional(),
});

function fieldSchema(field: Field): z.ZodType {
  switch (field.type) {
    case "text":
      return z.string().max(SHORT, `${field.label}: texto demasiado largo.`);
    case "textarea":
    case "paragraphs":
      return z.string().max(LONG * 4, `${field.label}: texto demasiado largo.`);
    case "link":
      return z.string().max(SHORT).refine(isSafeLink, `${field.label}: usa una ruta como /productos o una dirección https://`);
    case "boolean":
      return z.boolean();
    case "image":
      return imageSchema;
    case "select":
      return z.enum(field.options.map((option) => option.value) as [string, ...string[]], { error: `${field.label}: elige una opción.` });
    case "list":
      return z.array(objectSchema(field.fields)).max(field.max ?? 60, `${field.label}: demasiados elementos.`);
    case "lines":
      return z.array(z.string().max(LONG)).max(field.max ?? 60);
  }
}

export function objectSchema(fields: Field[]) {
  return z.object(Object.fromEntries(fields.map((field) => [field.key, fieldSchema(field)])));
}

export const emptyImage = (): ImageValue => ({ src: "", width: 0, height: 0, alt: "" });

export function emptyValue(field: Field): unknown {
  if (field.type === "boolean") return false;
  if (field.type === "image") return emptyImage();
  if (field.type === "select") return field.options[0]!.value;
  if (field.type === "list" || field.type === "lines") return [];
  return "";
}

export const emptyObject = (fields: Field[]): Record<string, unknown> => Object.fromEntries(fields.map((field) => [field.key, emptyValue(field)]));

/** Párrafos separados por una línea en blanco. */
export const splitParagraphs = (value: string) => value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
