"use client";

import { useEffect, useRef, useState } from "react";

type Term = { name: string; definition: string };

export default function DefinitionPopover(props: {
  terms: Term[];
  label?: string;
  className?: string;
}) {
  const { terms, label = "Definiciones", className } = props;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  // Cerrar al hacer click fuera
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div className={["relative inline-block", className].filter(Boolean).join(" ")} ref={ref}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
      >
        {label}
        <span aria-hidden>▾</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Definiciones"
          className="absolute z-40 mt-2 w-[320px] max-w-[90vw] rounded-lg border bg-popover p-3 text-popover-foreground shadow-xl"
        >
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Glosario
          </div>
          <ul className="space-y-2">
            {terms.map((t, i) => (
              <li key={`${t.name}-${i}`}>
                <div className="text-sm font-medium">{t.name}</div>
                <div className="text-sm text-muted-foreground">{t.definition}</div>
              </li>
            ))}
          </ul>
          <div className="mt-3 text-right">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
