# ADR-005: contenido editable desde el panel

- **Estado:** aceptado
- **Fecha:** 2026-12-08

## Contexto
Cambiar un texto, una foto o el orden de una página requería editar código y desplegar.

## Decisión
Editor por bloques propio dentro del panel (`/panel/contenido`).

- Documentos en `content_documents` (borrador y publicado), historial append-only en `content_versions`.
- Llaves: `site`, `page:<id>`, `product:<slug>`, `legal:<slug>`. Las páginas nuevas viven en `/p/<id>`.
- Los campos de cada bloque se definen una vez (`src/lib/content/`): de ahí salen formulario y validación.
- El contenido del código queda como valor inicial y respaldo si la base falla.
- Fotos en `content_media` (Postgres), reducidas en el navegador a 2000 px WebP, servidas en `/media/<id>`. No requiere bucket ni variables nuevas.
- Vista previa en `/vista-previa` con los mismos componentes del sitio.

## Alternativas
Constructor libre (permite romper el diseño en celular) y CMS externo (segundo panel y costo).

## Consecuencias
- Las fotos ocupan espacio en la base. Si crecen a cientos, pasarlas a almacenamiento público.
- Documentos legales: el historial guarda cada texto publicado, pero `STORE_TERMS_VERSION` sigue en código. Para saber qué texto aceptó un comprador, cruzar `terms_accepted_at` con `content_versions`.
- No editable desde el panel: datos de contacto (`content/legal/business.ts`), textos de carrito/checkout, correos, colores y tipografías, páginas de preventa.
