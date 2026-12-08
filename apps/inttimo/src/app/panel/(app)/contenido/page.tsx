import { listStoreProducts } from "@inttimo/database";
import type { Metadata } from "next";
import Link from "next/link";
import { DeletePageButton, NewPageForm } from "@/components/content/editor/PageActions";
import { legalDocuments } from "@/content/legal";
import { listPages } from "@/server/content/service";
import { getDb } from "@/server/presale/runtime";
import { Badge, Card, PageHeader, secondaryButtonClass } from "../../ui";

export const metadata: Metadata = { title: "Contenido del sitio" };

const editHref = (key: string) => `/panel/contenido/editar?key=${key}`;

function Row({ name, hint, href, children }: { name: string; hint?: string; href: string; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-medium">{name}</p>
        {hint && <p className="text-xs break-all text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        <Link prefetch={false} href={href} className={secondaryButtonClass}>Editar</Link>
      </div>
    </li>
  );
}

export default async function ContentIndexPage() {
  const db = getDb();
  const [pages, products] = await Promise.all([listPages(db), listStoreProducts(db)]);
  return (
    <div className="space-y-8">
      <PageHeader title="Contenido del sitio" subtitle="Cambia textos, fotos y el orden de cada página. Nada se ve en el sitio hasta que pulses Publicar." />
      <Card title="Páginas">
        <ul className="divide-y divide-border">
          {pages.map((page) => (
            <Row key={page.id} name={page.title} hint={page.path} href={editHref(`page:${page.id}`)}>
              {page.hasDraft && <Badge tone="attention">Borrador</Badge>}
              {!page.builtin && !page.live && <Badge>Sin publicar</Badge>}
              {!page.builtin && <DeletePageButton id={page.id} title={page.title} />}
            </Row>
          ))}
        </ul>
        <div className="mt-5 border-t border-border pt-5">
          <NewPageForm />
          <p className="mt-2 text-xs text-muted">Después de publicarla, agrégala al menú en «Menú, temas y preguntas».</p>
        </div>
      </Card>
      <Card title="Todo el sitio">
        <ul className="divide-y divide-border">
          <Row name="Menú, temas y preguntas" hint="Menú principal, pie de página, temas, franja de confianza y preguntas frecuentes" href={editHref("site")} />
        </ul>
      </Card>
      <Card title="Fichas de producto" description="Fotos y textos. El precio y las existencias están en Productos e inventario.">
        <ul className="divide-y divide-border">
          {products.map((product) => <Row key={product.id} name={product.name} hint={`/productos/${product.slug}`} href={editHref(`product:${product.slug}`)} />)}
        </ul>
      </Card>
      <Card title="Documentos legales" description="Tienen efecto legal: revisa antes de publicar. Cada versión publicada queda guardada.">
        <ul className="divide-y divide-border">
          {legalDocuments.map((doc) => <Row key={doc.slug} name={doc.shortTitle} href={editHref(`legal:${doc.slug}`)} />)}
        </ul>
      </Card>
    </div>
  );
}
