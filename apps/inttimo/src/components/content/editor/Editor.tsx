"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, buttonClass, inputClass, secondaryButtonClass } from "@/app/panel/ui";
import { blockDefinitions, blockTypes, type Block, type BlockType } from "@/lib/content/blocks";
import { legalFields, productFields, siteFields, type PageContent } from "@/lib/content/documents";
import { emptyObject } from "@/lib/content/fields";
import type { EditorDocument } from "@/server/content/service";
import { change, loadDocument } from "./client";
import { FieldsForm, move } from "./Fields";

type Status = { tone: "ok" | "error"; text: string } | null;

export function Editor({ documentKey, title }: { documentKey: string; title: string }) {
  const [doc, setDoc] = useState<EditorDocument | null>(null);
  const [data, setData] = useState<unknown>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [device, setDevice] = useState<"phone" | "desktop">("desktop");
  const [view, setView] = useState<"edit" | "preview">("edit");
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const isPage = documentKey.startsWith("page:");

  const load = useCallback(async () => {
    const result = await loadDocument<EditorDocument>(documentKey);
    if (!result.ok) return setStatus({ tone: "error", text: result.message });
    setDoc(result.data);
    setData(result.data.data);
    setDirty(false);
  }, [documentKey]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde el servidor
    void load();
  }, [load]);

  const send = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: "preview", data, selected }, window.location.origin);
  }, [data, selected]);
  useEffect(() => send(), [send]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "ready") send();
      if (event.data?.type === "select") {
        setSelected(event.data.id);
        setView("edit");
        document.getElementById(`form-${event.data.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setStageSize({ width: entry!.contentRect.width, height: entry!.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [doc]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (next: unknown) => {
    setData(next);
    setDirty(true);
    setStatus(null);
  };

  async function run(body: Record<string, unknown>, success: string) {
    setBusy(true);
    const result = await change(body);
    setBusy(false);
    if (!result.ok) return setStatus({ tone: "error", text: result.message });
    await load();
    setStatus({ tone: "ok", text: success });
  }

  if (!doc || data === null) return status ? <Alert>{status.text}</Alert> : <p className="text-sm text-muted">Cargando…</p>;

  const width = device === "phone" ? 390 : 1280;
  const scale = stageSize.width ? Math.min(1, stageSize.width / width) : 1;
  const pending = dirty || doc.hasDraft;

  return (
    <div className="space-y-4">
      <div className="sticky top-14 z-20 -mx-4 space-y-3 border-b border-border bg-bg px-4 py-3 lg:top-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/panel/contenido" onClick={(event) => { if (dirty && !window.confirm("Tienes cambios sin guardar. ¿Salir?")) event.preventDefault(); }} className="text-sm text-muted underline underline-offset-4">← Contenido</Link>
            <h1 className="font-serif text-3xl leading-tight font-medium">{title}</h1>
            <p className="text-xs text-muted">{dirty ? "Cambios sin guardar" : doc.hasDraft ? "Borrador guardado, sin publicar" : "Igual que el sitio"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {doc.hasDraft && <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => window.confirm("¿Descartar el borrador y volver a lo publicado?") && run({ action: "discard", key: documentKey }, "Borrador descartado.")}>Descartar</button>}
            <button type="button" disabled={busy || !dirty} className={secondaryButtonClass} onClick={() => run({ action: "save", key: documentKey, data }, "Borrador guardado. El público todavía no lo ve.")}>Guardar borrador</button>
            <button type="button" disabled={busy || (!pending && !!doc.publishedAt)} className={buttonClass} onClick={() => window.confirm("¿Publicar? Todas las personas verán estos cambios.") && run({ action: "publish", key: documentKey, data }, "Publicado. Ya está en el sitio.")}>Publicar</button>
          </div>
        </div>
        {status && <Alert tone={status.tone}>{status.text}</Alert>}
        <div className="flex gap-2 xl:hidden">
          {(["edit", "preview"] as const).map((option) => (
            <button key={option} type="button" aria-pressed={view === option} onClick={() => setView(option)} className={view === option ? buttonClass : secondaryButtonClass}>{option === "edit" ? "Editar" : "Ver cómo queda"}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[24rem_minmax(0,1fr)]">
        <div className={`min-w-0 space-y-4 ${view === "edit" ? "" : "max-xl:hidden"}`}>
          {isPage ? (
            <PageForm page={data as PageContent} onChange={update} selected={selected} onSelect={setSelected} />
          ) : (
            <FieldsForm fields={documentKey === "site" ? siteFields : documentKey.startsWith("legal:") ? legalFields : productFields} value={data as Record<string, unknown>} onChange={update} />
          )}
          {doc.versions.length > 0 && (
            <details className="border border-border bg-[#fffdf9] p-3 text-sm">
              <summary className="cursor-pointer font-medium">Historial ({doc.versions.length})</summary>
              <ul className="mt-3 divide-y divide-border">
                {doc.versions.map((version) => (
                  <li key={version.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 text-xs text-muted">{new Date(version.at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}<br />{version.by}</span>
                    <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => run({ action: "restore", key: documentKey, versionId: version.id }, "Versión recuperada como borrador. Revísala y publica.")}>Recuperar</button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <div className={`min-w-0 xl:sticky xl:top-40 xl:self-start ${view === "preview" ? "" : "max-xl:hidden"}`}>
          <div className="mb-2 flex gap-2">
            {(["desktop", "phone"] as const).map((option) => (
              <button key={option} type="button" aria-pressed={device === option} onClick={() => setDevice(option)} className={device === option ? buttonClass : secondaryButtonClass}>{option === "desktop" ? "Computadora" : "Celular"}</button>
            ))}
          </div>
          <div ref={stage} className="h-[70dvh] overflow-hidden border border-border bg-sand/40">
            <iframe
              ref={frame}
              title="Vista previa"
              src={`/vista-previa?key=${encodeURIComponent(documentKey)}`}
              style={{ width, height: stageSize.height / scale || "100%", transform: `scale(${scale})`, transformOrigin: "top left", marginLeft: Math.max(0, (stageSize.width - width * scale) / 2) }}
              className="bg-bg"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function PageForm({ page, onChange, selected, onSelect }: { page: PageContent; onChange: (page: PageContent) => void; selected: string | null; onSelect: (id: string | null) => void }) {
  const [adding, setAdding] = useState(false);
  const blocks = page.blocks;
  const setBlocks = (next: Block[]) => onChange({ ...page, blocks: next });
  const add = (type: BlockType) => {
    const block: Block = { id: crypto.randomUUID(), type, data: emptyObject(blockDefinitions[type].fields) };
    setBlocks([...blocks, block]);
    onSelect(block.id);
    setAdding(false);
  };
  const small = "grid size-9 place-items-center border border-border bg-[#fffdf9] text-sm hover:border-fg/40 disabled:opacity-30";
  return (
    <>
      <details className="border border-border bg-[#fffdf9] p-3 text-sm">
        <summary className="cursor-pointer font-medium">Nombre de la página y Google</summary>
        <label className="mt-3 block font-medium">Nombre<input value={page.title} onChange={(event) => onChange({ ...page, title: event.target.value })} className={inputClass} /></label>
        <label className="mt-3 block font-medium">Descripción en Google<textarea value={page.description} onChange={(event) => onChange({ ...page, description: event.target.value })} className={inputClass} /></label>
      </details>
      <p className="text-sm text-muted">Toca un bloque (aquí o en la vista previa) para cambiarlo.</p>
      <ol className="space-y-2">
        {blocks.map((block, index) => {
          const definition = blockDefinitions[block.type];
          const open = selected === block.id;
          return (
            <li key={block.id} id={`form-${block.id}`} className={`scroll-mt-48 border bg-[#fffdf9] ${open ? "border-bronze" : "border-border"}`}>
              <div className="flex items-center gap-1 p-1.5">
                <button type="button" aria-expanded={open} onClick={() => onSelect(open ? null : block.id)} className="min-h-9 min-w-0 flex-1 truncate px-2 text-left text-sm">
                  <span className={`font-medium ${block.hidden ? "text-muted line-through" : ""}`}>{definition.label}</span>
                  <span className="ml-2 text-muted">{String(block.data.title ?? "").replace(/\*/g, "")}</span>
                </button>
                <button type="button" className={small} aria-label="Subir bloque" disabled={index === 0} onClick={() => setBlocks(move(blocks, index, index - 1))}>↑</button>
                <button type="button" className={small} aria-label="Bajar bloque" disabled={index === blocks.length - 1} onClick={() => setBlocks(move(blocks, index, index + 1))}>↓</button>
              </div>
              {open && (
                <div className="space-y-4 border-t border-border p-3">
                  <p className="text-xs text-muted">{definition.help}</p>
                  <FieldsForm fields={definition.fields} value={block.data} onChange={(next) => setBlocks(blocks.map((current) => (current.id === block.id ? { ...current, data: next } : current)))} />
                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <button type="button" className={secondaryButtonClass} onClick={() => setBlocks(blocks.map((current) => (current.id === block.id ? { ...current, hidden: !current.hidden } : current)))}>{block.hidden ? "Mostrar" : "Ocultar"}</button>
                    <button type="button" className={secondaryButtonClass} onClick={() => setBlocks([...blocks.slice(0, index + 1), { ...structuredClone(block), id: crypto.randomUUID() }, ...blocks.slice(index + 1)])}>Duplicar</button>
                    <button type="button" className={secondaryButtonClass} onClick={() => window.confirm(`¿Quitar el bloque «${definition.label}»?`) && setBlocks(blocks.filter((current) => current.id !== block.id))}>Quitar</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {adding ? (
        <ul className="space-y-1 border border-border bg-[#fffdf9] p-2">
          {blockTypes.map((type) => (
            <li key={type}>
              <button type="button" onClick={() => add(type)} className="block w-full px-2 py-2 text-left text-sm hover:bg-sand/70">
                <span className="font-medium">{blockDefinitions[type].label}</span>
                <span className="block text-xs text-muted">{blockDefinitions[type].help}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" className={`${secondaryButtonClass} w-full`} onClick={() => setAdding(true)}>+ Agregar bloque</button>
      )}
    </>
  );
}
