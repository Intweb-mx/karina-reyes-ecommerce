import Image from "next/image";
import type { ReactNode } from "react";
import { PlaceholderTag } from "@/components/presale/sections/PresaleHero";
import { ProductCard, TerritoryGrid, TrustStrip } from "@/components/store/Blocks";
import { FaqList } from "@/components/store/FaqList";
import { FaqSearch } from "@/components/store/FaqSearch";
import { ChurchQuoteForm } from "@/components/store/forms/ChurchQuoteForm";
import { ContactForm } from "@/components/store/forms/ContactForm";
import { PageHero, SectionHeading } from "@/components/store/PageHero";
import { SupportChannels } from "@/components/store/SupportChannels";
import { AnchorButton, ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { CheckIcon } from "@/components/ui/icons";
import { legalDocuments } from "@/content/legal";
import type { Block } from "@/lib/content/blocks";
import type { SiteContent } from "@/lib/content/documents";
import { splitParagraphs, type ImageValue } from "@/lib/content/fields";
import { formatMoney } from "@/lib/format";
import type { ProductSummary } from "@/lib/store/contract";
import { pendingBackendEnabled } from "@/lib/store/flags";
import Link from "next/link";

type Context = { site: SiteContent; products: ProductSummary[] };

/** `*palabras*` en cursiva. */
function emphasis(value: string): ReactNode {
  return value.split(/\*([^*]+)\*/).map((part, index) => (index % 2 ? <em key={index} className="font-normal">{part}</em> : part));
}

function Button({ label, href, variant }: { label: string; href: string; variant?: "inverse" }) {
  if (!label || !href) return null;
  return href.startsWith("#") ? <AnchorButton href={href} variant={variant} arrow="down">{label}</AnchorButton> : <ButtonLink href={href} variant={variant}>{label}</ButtonLink>;
}

function Photo({ image, className, sizes }: { image: ImageValue; className: string; sizes: string }) {
  return (
    <div className={`relative overflow-hidden ${className} ${image.fit === "contain" ? "bg-white" : ""}`}>
      <Image src={image.src} alt={image.alt} fill sizes={sizes} className={image.fit === "contain" ? "object-contain p-[8%]" : "object-cover"} />
      {image.placeholder && <PlaceholderTag />}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-8 space-y-3 text-sm">
      {items.filter(Boolean).map((item) => (
        <li key={item} className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ink text-on-ink"><CheckIcon className="size-3" /></span>
          {item}
        </li>
      ))}
    </ul>
  );
}

function Heading({ d, align }: { d: Record<string, string>; align?: "left" }) {
  if (!d.title && !d.eyebrow) return null;
  return <SectionHeading align={align} eyebrow={d.eyebrow} title={emphasis(d.title ?? "")} body={d.body || undefined} />;
}

const panelClass = "border border-border bg-[#fffdf9] p-6 shadow-[0_30px_60px_-40px_rgb(34_28_23/0.45)] sm:p-8";

// Los datos ya vienen validados contra la definición de cada bloque (lib/content/blocks.ts).
function BlockView({ block, first, site, products }: { block: Block; first: boolean } & Context) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = block.data as any;
  switch (block.type) {
    case "hero": {
      const dark = d.tone === "dark";
      const actions = (d.primaryLabel && d.primaryHref) || (d.secondaryLabel && d.secondaryHref);
      return (
        <PageHero
          tone={d.tone}
          size={d.size}
          eyebrow={d.eyebrow}
          title={emphasis(d.title)}
          body={d.body || undefined}
          image={d.image?.src ? d.image : undefined}
          actions={actions ? <><Button label={d.primaryLabel} href={d.primaryHref} variant={dark ? "inverse" : undefined} /><Button label={d.secondaryLabel} href={d.secondaryHref} variant={dark ? "inverse" : undefined} /></> : undefined}
        />
      );
    }
    case "territories":
      return (
        <section className="container-page section-y">
          <Reveal><Heading d={d} /></Reveal>
          <div className="mt-12"><TerritoryGrid linkTo={d.linked ? "/para-matrimonios" : undefined} items={site.territories} /></div>
        </section>
      );
    case "territorySections":
      return (
        <section className="border-y border-border/70 bg-surface">
          <div className="container-page section-y space-y-16">
            {site.territories.map((territory) => {
              const matches = products.filter((product) => product.territories.includes(territory.id));
              return (
                <Reveal key={territory.id}>
                  <section id={territory.id} aria-labelledby={`t-${territory.id}`} className="scroll-mt-24 grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start">
                    <div>
                      <p className="eyebrow text-muted">Territorio</p>
                      <h2 id={`t-${territory.id}`} className="mt-3 font-serif text-4xl font-medium">{territory.title}</h2>
                      <p className="mt-2 text-muted">{territory.body}</p>
                    </div>
                    {matches.length ? (
                      <ul className="grid gap-5 sm:grid-cols-2">{matches.map((product) => <li key={product.id}><ProductCard product={product} /></li>)}</ul>
                    ) : (
                      <p className="border border-dashed border-border px-5 py-8 text-center text-sm text-muted">{d.emptyText}</p>
                    )}
                  </section>
                </Reveal>
              );
            })}
          </div>
        </section>
      );
    case "featured": {
      const product = products.find((candidate) => candidate.slug === d.productSlug);
      if (!product) return null;
      const photo: ImageValue = d.image?.src ? d.image : product.image;
      return (
        <section className="surface-ink grid bg-ink text-on-ink lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Reveal className="flex flex-col justify-center px-6 py-14 sm:px-12 lg:py-20 xl:px-20">
            <p className="eyebrow text-on-ink-muted">{d.eyebrow}</p>
            <h2 className="mt-4 font-serif text-[clamp(3rem,6vw,4.75rem)] leading-none font-medium">{product.name}</h2>
            <p className="mt-3 font-serif text-2xl text-on-ink/85 italic">{product.tagline}</p>
            {d.body && <p className="mt-5 max-w-md leading-relaxed text-on-ink-muted">{d.body}</p>}
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <ButtonLink href={`/productos/${product.slug}`} variant="inverse">Conoce {product.name}</ButtonLink>
              {product.price && <p className="font-serif text-3xl lining-nums">{formatMoney(product.price.amount, product.price.currency)}</p>}
            </div>
          </Reveal>
          <Photo image={photo} className="min-h-80 lg:min-h-[34rem]" sizes="(min-width: 1024px) 55vw, 100vw" />
        </section>
      );
    }
    case "products": {
      const slugs: string[] = d.slugs.map((slug: string) => slug.trim()).filter(Boolean);
      const list = slugs.length ? slugs.flatMap((slug) => products.filter((product) => product.slug === slug)) : products;
      if (!list.length && !d.comingTitle) return null;
      return (
        <section className="container-page section-y">
          <Reveal><Heading d={d} /></Reveal>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((product, index) => <Reveal as="li" key={product.id} delay={index * 80}><ProductCard product={product} /></Reveal>)}
            {d.comingTitle && (
              <li className="flex min-h-80 flex-col items-center justify-center border border-dashed border-border px-6 text-center">
                <p className="font-serif text-2xl">{d.comingTitle}</p>
                <p className="mt-2 max-w-xs text-sm text-muted">{d.comingBody}</p>
              </li>
            )}
          </ul>
        </section>
      );
    }
    case "cards":
      return (
        <section className="container-page section-y">
          <Reveal><Heading d={d} /></Reveal>
          <ul className="mt-12 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {d.items.map((item: { title: string; body: string }, index: number) => (
              <Reveal as="li" key={index} delay={index * 60} className="bg-bg px-6 py-8 text-center">
                <p className="font-serif text-2xl font-medium">{item.title}</p>
                <p className="mt-2 text-sm text-muted">{item.body}</p>
              </Reveal>
            ))}
          </ul>
        </section>
      );
    case "statements":
      return (
        <section className="border-y border-border/70 bg-surface">
          <div className="container-page grid gap-12 section-y md:grid-cols-2">
            {d.items.map((item: { eyebrow: string; body: string }, index: number) => (
              <Reveal key={index} delay={index * 120}>
                <p className="eyebrow text-muted">{item.eyebrow}</p>
                <p className="mt-4 font-serif text-[clamp(2rem,4vw,2.75rem)] leading-tight">{item.body}</p>
              </Reveal>
            ))}
          </div>
        </section>
      );
    case "split":
      return (
        <section className={`container-page grid items-center gap-10 section-y ${d.image.src ? "lg:grid-cols-2" : ""}`}>
          <Reveal className={d.side === "left" ? "lg:order-2" : ""}>
            <Heading d={d} align="left" />
            <Bullets items={d.bullets} />
            <div className="mt-8"><Button label={d.buttonLabel} href={d.buttonHref} /></div>
          </Reveal>
          {d.image.src && <Photo image={d.image} className="aspect-[4/3]" sizes="(min-width: 1024px) 50vw, 100vw" />}
        </section>
      );
    case "text":
      return (
        <section className="container-page section-y">
          <div className="mx-auto max-w-2xl text-center">
            {d.eyebrow && <p className="eyebrow text-muted">{d.eyebrow}</p>}
            {d.title && <h2 className="mt-4 font-serif text-3xl">{emphasis(d.title)}</h2>}
            {splitParagraphs(d.body).map((paragraph, index) => <p key={index} className="mt-4 leading-relaxed text-muted">{paragraph}</p>)}
            <div className="mt-10"><Button label={d.buttonLabel} href={d.buttonHref} /></div>
          </div>
        </section>
      );
    case "image":
      if (!d.image.src) return null;
      return (
        <figure className="container-page section-y">
          <Image src={d.image.src} alt={d.image.alt} width={d.image.width || 1600} height={d.image.height || 900} sizes="100vw" className="h-auto w-full" />
          {d.caption && <figcaption className="mt-3 text-center text-sm text-muted">{d.caption}</figcaption>}
        </figure>
      );
    case "cta":
      return (
        <section className="container-page section-y">
          <div className="flex flex-col gap-6 border border-border bg-surface p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-serif text-3xl font-medium">{d.title}</h2>
              {d.body && <p className="mt-2 text-muted">{d.body}</p>}
            </div>
            <Button label={d.buttonLabel} href={d.buttonHref} />
          </div>
        </section>
      );
    case "trust":
      return (
        <section className={`border-border/70 ${first ? "" : "border-t"} bg-surface`}>
          <div className="container-page py-12"><TrustStrip items={site.trust} /></div>
        </section>
      );
    case "help":
      return (
        <div className="container-page grid gap-12 section-y lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <section aria-label="Preguntas frecuentes"><FaqSearch faqs={site.faqs} /></section>
          <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
            <div className="border border-border bg-surface p-6">
              <p className="font-serif text-2xl font-medium">{d.asideTitle}</p>
              <p className="mt-1 text-sm text-muted">{d.asideBody}</p>
              <div className="mt-5"><SupportChannels /></div>
              <ButtonLink href="/contacto" size="md" className="mt-5 w-full">Ir a contacto</ButtonLink>
            </div>
            <nav aria-label="Políticas" className="text-sm">
              <p className="eyebrow text-muted">Políticas</p>
              <ul className="mt-3 space-y-2">
                {legalDocuments.map((doc) => <li key={doc.slug}><Link href={`/${doc.slug}`} className="underline underline-offset-4 hover:text-fg">{doc.shortTitle}</Link></li>)}
              </ul>
            </nav>
          </aside>
        </div>
      );
    case "contact": {
      const quick = site.faqs.filter((faq) => ["como-comprar", "metodos-pago", "envios-mexico", "tiempo-preparacion", "devoluciones"].includes(faq.id));
      return (
        <div className="container-page grid gap-12 section-y lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <section className={panelClass}>
            <h2 className="font-serif text-3xl font-medium">{d.title}</h2>
            <p className="mt-1 mb-7 text-sm text-muted">{d.body}</p>
            {pendingBackendEnabled ? <ContactForm /> : <SupportChannels />}
          </section>
          <aside>
            <h2 className="font-serif text-2xl font-medium">Preguntas rápidas</h2>
            <div className="mt-4"><FaqList faqs={quick} /></div>
            <Link href="/ayuda" className="mt-4 inline-block text-sm underline underline-offset-4">Ver todas las preguntas</Link>
          </aside>
        </div>
      );
    }
    case "church":
      return (
        <section className="border-y border-border/70 bg-surface">
          <div className="container-page grid gap-10 section-y lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <Reveal>
              <Heading d={d} align="left" />
              <Bullets items={d.bullets} />
            </Reveal>
            <div id="cotizacion" className={`scroll-mt-24 ${panelClass}`}>
              <h2 className="font-serif text-3xl font-medium">{d.formTitle}</h2>
              <p className="mt-1 mb-7 text-sm text-muted">{d.formBody}</p>
              {pendingBackendEnabled ? <ChurchQuoteForm /> : <SupportChannels />}
            </div>
          </div>
        </section>
      );
    default:
      return null;
  }
}

export function PageBlocks({ blocks, site, products, wrap }: { blocks: Block[]; wrap?: (block: Block, view: ReactNode) => ReactNode } & Context) {
  return (
    <main>
      {blocks
        .filter((block) => wrap || !block.hidden)
        .map((block, index) => {
          const view = <BlockView block={block} first={index === 0} site={site} products={products} />;
          return <div key={block.id}>{wrap ? wrap(block, view) : view}</div>;
        })}
    </main>
  );
}
