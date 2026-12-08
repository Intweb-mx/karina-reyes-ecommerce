import { getContentDocument, listContentVersions, type Database } from "@inttimo/database";
import { createTestDatabase } from "@inttimo/database/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUILTIN_PAGES, LEGAL_SLUGS, schemaFor, type PageContent } from "../src/lib/content/documents.ts";
import { isSafeImageSrc, isSafeLink } from "../src/lib/content/fields.ts";
import { createAdminProduct, listAdminProducts } from "../src/server/store/admin.ts";
import { productContentLookup } from "../src/server/content/products.ts";
import { addPhoto, createPage, defaultFor, deletePage, discard, listPages, loadForEditor, publish, restore, saveDraft } from "../src/server/content/service.ts";

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());

const home = () => structuredClone(defaultFor("page:inicio") as PageContent);

describe("contenido inicial", () => {
  it("todo lo que sale del código pasa la validación del editor", () => {
    const keys = ["site", ...Object.keys(BUILTIN_PAGES).map((id) => `page:${id}`), ...LEGAL_SLUGS.map((slug) => `legal:${slug}`), "product:uno-mas-uno", "product:uno-mas-uno-duo", "product:despues-de-la-pregunta"];
    for (const key of keys) {
      const result = schemaFor(key)!.safeParse(defaultFor(key));
      expect(result.success, `${key}: ${result.error?.message}`).toBe(true);
    }
  });
});

describe("seguridad de enlaces y fotos", () => {
  it("rechaza esquemas peligrosos y orígenes ajenos", () => {
    for (const bad of ["javascript:alert(1)", "//evil.com", "http://x.com", "data:text/html,x", "/\\evil.com"]) expect(isSafeLink(bad), bad).toBe(false);
    for (const good of ["/productos", "#cotizacion", "https://wa.me/1", "mailto:a@b.mx", ""]) expect(isSafeLink(good), good).toBe(true);
    for (const bad of ["https://evil.com/a.jpg", "/images/../secreto", "/api/panel"]) expect(isSafeImageSrc(bad), bad).toBe(false);
  });

  it("no guarda un bloque con un enlace peligroso", async () => {
    const page = home();
    page.blocks[0]!.data.primaryHref = "javascript:alert(1)";
    expect((await publish(db, "page:inicio", page, "a@x.mx")).ok).toBe(false);
  });

  it("solo acepta fotos de verdad", async () => {
    expect((await addPhoto(db, new TextEncoder().encode("<svg/>"), { name: "x.svg", width: 1, height: 1 }, "a@x.mx")).ok).toBe(false);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
    const saved = await addPhoto(db, png, { name: "x.png", width: 10, height: 10 }, "a@x.mx");
    expect(saved.ok && isSafeImageSrc(saved.data.src)).toBe(true);
  });
});

describe("borrador, publicación e historial", () => {
  it("el borrador no se publica solo y se puede volver a una versión anterior", async () => {
    const first = home();
    first.title = "Primera";
    await publish(db, "page:inicio", first, "a@x.mx");
    await saveDraft(db, "page:inicio", { ...first, title: "Borrador" }, "a@x.mx");
    let row = await getContentDocument(db, "page:inicio");
    expect((row!.published as PageContent).title).toBe("Primera");
    expect((row!.draft as PageContent).title).toBe("Borrador");

    await publish(db, "page:inicio", { ...first, title: "Segunda" }, "a@x.mx");
    const versions = await listContentVersions(db, "page:inicio");
    expect(versions).toHaveLength(2);
    const old = versions.find((v) => (v.data as PageContent).title === "Primera")!;
    expect((await restore(db, "page:inicio", old.id, "a@x.mx")).ok).toBe(true);
    const editor = await loadForEditor(db, "page:inicio");
    expect(editor.ok && (editor.data.data as PageContent).title).toBe("Primera");
    row = await getContentDocument(db, "page:inicio");
    expect((row!.published as PageContent).title).toBe("Segunda");
    expect((await restore(db, "page:filosofia", old.id, "a@x.mx")).ok).toBe(false);
  });
});

describe("páginas nuevas", () => {
  it("se crean como borrador, no chocan y se borran; las de siempre no", async () => {
    const created = await createPage(db, "Retiro de Otoño", "a@x.mx");
    expect(created.ok && created.data.key).toBe("page:retiro-de-otono");
    expect((await createPage(db, "Retiro de otoño", "a@x.mx")).ok).toBe(false);
    expect((await createPage(db, "Productos", "a@x.mx")).ok).toBe(false);
    expect((await listPages(db)).find((p) => p.id === "retiro-de-otono")).toMatchObject({ live: false, path: "/p/retiro-de-otono" });
    await discard(db, "page:retiro-de-otono");
    expect((await listPages(db)).some((p) => p.id === "retiro-de-otono")).toBe(false);
    expect((await deletePage(db, "inicio")).ok).toBe(false);
  });
});

describe("fichas de producto", () => {
  it("lo publicado reemplaza al código; sin foto se ignora", async () => {
    const doc = structuredClone(defaultFor("product:uno-mas-uno")) as { tagline: string; image: { src: string } };
    doc.tagline = "Nueva frase";
    await publish(db, "product:uno-mas-uno", doc, "a@x.mx");
    expect((await productContentLookup(db))("uno-mas-uno")!.tagline).toBe("Nueva frase");
    doc.image.src = "";
    await publish(db, "product:uno-mas-uno", doc, "a@x.mx");
    expect((await productContentLookup(db))("uno-mas-uno")!.tagline).not.toBe("Nueva frase");
    expect((await productContentLookup(db))("no-existe")).toBeNull();
  });
});

describe("producto nuevo desde el panel", () => {
  it("aparece en la lista, oculto y sin existencias; el nombre repetido se rechaza", async () => {
    const actor = { email: "a@x.mx", audit: async () => {} };
    const created = await createAdminProduct({ db }, { name: "Cartas de Viaje", price: 25000 }, actor);
    expect(created.ok && created.data).toMatchObject({ slug: "cartas-de-viaje", published: false, inventory: { onHand: 0 } });
    const list = await listAdminProducts({ db });
    expect(list.ok && list.data.products.map((p) => p.slug)).toContain("cartas-de-viaje");
    expect((await createAdminProduct({ db }, { name: "Cartas de viaje", price: 100 }, actor)).ok).toBe(false);
  });
});
