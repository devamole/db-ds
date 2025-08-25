import type { ReactNode } from "react";

export default function ErrorState({
  title = "Ocurrió un error",
  message,
  details,
  onRetry,
  className,
  footer,
}: {
  title?: string;
  message: string;
  details?: string;
  onRetry?: () => void;
  className?: string;
  footer?: ReactNode; // enlaces de ayuda, docs, etc.
}) {
  return (
    <div
      className={[
        "rounded-xl border border-destructive/40 bg-destructive/5 p-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="alert"
      aria-live="assertive"
    >
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <p className="text-sm">{message}</p>
      {details ? (
        <pre className="mt-2 max-h-40 overflow-auto rounded bg-background p-2 text-xs text-muted-foreground">
          {details}
        </pre>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
          >
            Reintentar
          </button>
        ) : null}
        {footer ? <div className="text-xs text-muted-foreground">{footer}</div> : null}
      </div>
    </div>
  );
}
