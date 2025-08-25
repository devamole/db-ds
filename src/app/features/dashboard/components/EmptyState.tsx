import Link from "next/link";
import type { ReactNode } from "react";

type Action =
  | { type: "button"; label: string; onClick: () => void }
  | { type: "link"; label: string; href: string; target?: "_blank" | "_self" };

export default function EmptyState({
  title = "Sin datos",
  description,
  icon,
  actions = [],
  className,
  children,
}: {
  title?: string;
  description?: string;
  icon?: ReactNode;
  actions?: Action[];
  className?: string;
  children?: ReactNode; // contenido adicional (p. ej., sugerencias)
}) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center gap-2 rounded-xl border bg-card p-8 text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="status"
      aria-live="polite"
    >
      {icon ? <div className="mb-1 text-3xl">{icon}</div> : null}
      <h3 className="text-base font-semibold">{title}</h3>
      {description ? (
        <p className="max-w-prose text-sm text-muted-foreground">{description}</p>
      ) : null}

      {children}

      {actions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {actions.map((a, i) =>
            a.type === "button" ? (
              <button
                key={`${a.label}-${i}`}
                onClick={a.onClick}
                className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
              >
                {a.label}
              </button>
            ) : (
              <Link
                key={`${a.label}-${i}`}
                href={a.href}
                target={a.target ?? "_self"}
                className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
              >
                {a.label}
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );
}
