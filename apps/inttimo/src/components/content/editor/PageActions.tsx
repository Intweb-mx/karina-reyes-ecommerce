"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClass, inputClass, secondaryButtonClass } from "@/app/panel/ui";
import { change } from "./client";

export function NewPageForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const result = await change<{ key: string }>({ action: "createPage", title });
        setBusy(false);
        if (result.ok) router.push(`/panel/contenido/editar?key=${result.data.key}`);
        else setError(result.message);
      }}
    >
      <label className="min-w-56 flex-1 text-sm font-medium">
        Nombre de la página nueva
        <input value={title} onChange={(event) => setTitle(event.target.value)} required className={inputClass} />
      </label>
      <button type="submit" disabled={busy} className={buttonClass}>Crear página</button>
      {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
    </form>
  );
}

export function DeletePageButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={secondaryButtonClass}
      onClick={async () => {
        if (!window.confirm(`¿Borrar la página «${title}»? Dejará de verse en el sitio.`)) return;
        const result = await change({ action: "deletePage", id });
        if (result.ok) router.refresh();
        else window.alert(result.message);
      }}
    >
      Borrar
    </button>
  );
}
