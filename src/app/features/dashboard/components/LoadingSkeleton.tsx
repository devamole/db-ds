type Variant = "card" | "chart" | "table-row" | "text" | "block";

export default function LoadingSkeleton({
  variant = "block",
  lines = 3,
  className,
}: {
  variant?: Variant;
  lines?: number; // usado por "text"
  className?: string;
}) {
  if (variant === "card") {
    return (
      <div className={["rounded-xl border p-4 animate-pulse", className].filter(Boolean).join(" ")}>
        <div className="h-4 w-24 rounded bg-muted" />
        <div className="mt-3 h-8 w-32 rounded bg-muted" />
        <div className="mt-4 h-2 w-full rounded bg-muted" />
      </div>
    );
  }

  if (variant === "chart") {
    return (
      <div className={["h-80 w-full animate-pulse rounded-lg bg-muted", className].filter(Boolean).join(" ")} />
    );
  }

  if (variant === "table-row") {
    return (
      <tr className="animate-pulse">
        <td colSpan={999} className="px-3 py-4">
          <div className="h-10 w-full rounded bg-muted" />
        </td>
      </tr>
    );
  }

  if (variant === "text") {
    return (
      <div className={["animate-pulse", className].filter(Boolean).join(" ")}>
        {Array.from({ length: Math.max(1, lines) }).map((_, i) => (
          <div key={i} className="mb-2 h-4 w-full rounded bg-muted last:mb-0" />
        ))}
      </div>
    );
  }

  // "block" por defecto
  return <div className={["h-12 w-full animate-pulse rounded bg-muted", className].filter(Boolean).join(" ")} />;
}
