"use client";

import Image from "next/image";
import { useRef, useState, type DragEvent } from "react";
import { buttonClass, inputClass, secondaryButtonClass } from "@/app/panel/ui";
import { emptyObject, type Field, type ImageValue } from "@/lib/content/fields";
import { listPhotos, uploadPhoto, type Photo } from "./client";

type Values = Record<string, unknown>;

export function FieldsForm({ fields, value, onChange }: { fields: Field[]; value: Values; onChange: (value: Values) => void }) {
  return (
    <div className="space-y-4">
      {fields.map((field) => (
        <FieldInput key={field.key} field={field} value={value[field.key]} onChange={(next) => onChange({ ...value, [field.key]: next })} />
      ))}
    </div>
  );
}

const Help = ({ text }: { text?: string }) => (text ? <span className="mt-1 block text-xs font-normal text-muted">{text}</span> : null);

function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (value: unknown) => void }) {
  if (field.type === "image") return <ImageField label={field.label} value={value as ImageValue} onChange={onChange} />;
  if (field.type === "list") return <ListField field={field} value={(value as Values[]) ?? []} onChange={onChange} />;
  if (field.type === "boolean") {
    return (
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
        <input type="checkbox" checked={!!value} onChange={(event) => onChange(event.target.checked)} className="size-5" />
        {field.label}
      </label>
    );
  }
  const text = field.type === "lines" ? ((value as string[]) ?? []).join("\n") : ((value as string) ?? "");
  const long = field.type === "textarea" || field.type === "paragraphs" || field.type === "lines";
  return (
    <label className="block text-sm font-medium">
      {field.label}
      {field.type === "select" ? (
        <select value={text} onChange={(event) => onChange(event.target.value)} className={inputClass}>
          {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : long ? (
        <textarea value={text} rows={Math.min(14, Math.max(3, Math.ceil(text.length / 55) + 1))} onChange={(event) => onChange(field.type === "lines" ? event.target.value.split("\n") : event.target.value)} className={`${inputClass} resize-y`} />
      ) : (
        <input value={text} onChange={(event) => onChange(event.target.value)} placeholder={field.type === "link" ? "/productos" : undefined} className={inputClass} />
      )}
      <Help text={field.help} />
    </label>
  );
}

const iconButton = "grid size-9 place-items-center border border-border bg-[#fffdf9] text-sm hover:border-fg/40 disabled:opacity-30";

export function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

function ListField({ field, value, onChange }: { field: Extract<Field, { type: "list" }>; value: Values[]; onChange: (value: Values[]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const summary = (item: Values) => {
    const first = field.fields.map((f) => item[f.key]).find((v, i) => typeof v === "string" && v && !["id", "key"].includes(field.fields[i]!.key));
    return (first as string | undefined) ?? (item.photo as ImageValue | undefined)?.alt ?? "";
  };
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="mb-1 text-sm font-medium">{field.label}</legend>
      {value.map((item, index) => (
        <div key={index} className="border border-border bg-[#fffdf9]">
          <div className="flex items-center gap-1 p-1.5">
            <button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? null : index)} className="min-h-9 min-w-0 flex-1 truncate px-2 text-left text-sm">
              {field.itemLabel} {index + 1}
              <span className="ml-2 text-muted">{summary(item)}</span>
            </button>
            <button type="button" className={iconButton} aria-label="Subir" disabled={index === 0} onClick={() => { onChange(move(value, index, index - 1)); setOpen(null); }}>↑</button>
            <button type="button" className={iconButton} aria-label="Bajar" disabled={index === value.length - 1} onClick={() => { onChange(move(value, index, index + 1)); setOpen(null); }}>↓</button>
            <button type="button" className={iconButton} aria-label="Quitar" onClick={() => { if (window.confirm(`¿Quitar ${field.itemLabel.toLowerCase()} ${index + 1}?`)) { onChange(value.filter((_, i) => i !== index)); setOpen(null); } }}>✕</button>
          </div>
          {open === index && (
            <div className="border-t border-border p-3">
              <FieldsForm fields={field.fields} value={item} onChange={(next) => onChange(value.map((current, i) => (i === index ? next : current)))} />
            </div>
          )}
        </div>
      ))}
      {value.length < (field.max ?? 60) && (
        <button type="button" className={secondaryButtonClass} onClick={() => { onChange([...value, emptyObject(field.fields)]); setOpen(value.length); }}>
          + Agregar {field.itemLabel.toLowerCase()}
        </button>
      )}
    </fieldset>
  );
}

function ImageField({ label, value, onChange }: { label: string; value: ImageValue; onChange: (value: ImageValue) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [library, setLibrary] = useState<Photo[] | null>(null);
  const pick = (photo: Photo) => {
    onChange({ src: photo.src, width: photo.width, height: photo.height, alt: value?.alt ?? "", ...(value?.fit ? { fit: value.fit } : {}) });
    setLibrary(null);
  };
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError(null);
    const result = await uploadPhoto(file);
    setBusy(false);
    if (result.ok) pick(result.data);
    else setError(result.message);
  }
  const drop = (event: DragEvent) => {
    event.preventDefault();
    void upload(event.dataTransfer.files[0]);
  };
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div onDragOver={(event) => event.preventDefault()} onDrop={drop} className="relative grid aspect-[16/9] place-items-center overflow-hidden border border-dashed border-border bg-surface text-sm text-muted">
        {value?.src ? <Image src={value.src} alt="" fill sizes="400px" className="object-contain" /> : <span>Arrastra una foto aquí</span>}
        {busy && <span className="absolute inset-0 grid place-items-center bg-ink/60 text-on-ink">Subiendo…</span>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={busy} onClick={() => input.current?.click()}>Subir foto</button>
        <button type="button" className={secondaryButtonClass} onClick={async () => { if (library) return setLibrary(null); const result = await listPhotos(); if (result.ok) setLibrary(result.data.photos); else setError(result.message); }}>Mis fotos</button>
        {value?.src && <button type="button" className={secondaryButtonClass} onClick={() => onChange({ src: "", width: 0, height: 0, alt: "" })}>Quitar</button>}
      </div>
      {library && (
        <div className="grid max-h-60 grid-cols-3 gap-2 overflow-y-auto border border-border p-2">
          {library.length === 0 && <p className="col-span-3 p-3 text-sm text-muted">Todavía no has subido fotos.</p>}
          {library.map((photo) => (
            <button key={photo.src} type="button" onClick={() => pick(photo)} aria-label={`Usar ${photo.name}`} className="relative aspect-square border border-border hover:border-bronze">
              <Image src={photo.src} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {value?.src && (
        <>
          <label className="block text-sm font-medium">
            Descripción de la foto
            <input value={value.alt} onChange={(event) => onChange({ ...value, alt: event.target.value, placeholder: undefined })} className={inputClass} />
            <Help text="La leen Google y las personas que no pueden ver la imagen." />
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={value.fit === "contain"} onChange={(event) => onChange({ ...value, fit: event.target.checked ? "contain" : undefined })} className="size-4" />
            Mostrar completa, sin recortar
          </label>
        </>
      )}
    </fieldset>
  );
}
