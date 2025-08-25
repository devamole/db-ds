type Action =
  | { type: "button"; label: string; onClick: () => void; title?: string }
  | { type: "link"; label: string; href: string; title?: string; target?: "_blank" | "_self"; download?: boolean };

export default function GraphHeader(props: {
  title: string;
  subtitle?: string;
  info?: string;         // tooltip text
  actions?: Action[];    // botones a la derecha
  rightSlot?: React.ReactNode; // contenido adicional (p.ej., select)
  className?: string;
}) {
  const { title, subtitle, info, actions = [], rightSlot, className } = props;

  return (
    <div className={["mb-3 flex items-start justify-between gap-2", className].filter(Boolean).join(" ")}>
      <div>
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
          {info ? (
            <span
              className="cursor-help text-xs text-muted-foreground"
              title={info}
              aria-label={info}
            >
              ℹ︎
            </span>
          ) : null}
        </div>
        {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>

      <div className="flex items-center gap-2">
        {rightSlot}
        {actions.map((a, i) =>
          a.type === "button" ? (
            <button
              key={`${a.label}-${i}`}
              onClick={a.onClick}
              title={a.title}
              className="rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
              type="button"
            >
              {a.label}
            </button>
          ) : (
            <a
              key={`${a.label}-${i}`}
              href={a.href}
              target={a.target ?? "_self"}
              rel={a.target === "_blank" ? "noreferrer" : undefined}
              title={a.title}
              download={a.download}
              className="rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
            >
              {a.label}
            </a>
          )
        )}
      </div>
    </div>
  );
}
