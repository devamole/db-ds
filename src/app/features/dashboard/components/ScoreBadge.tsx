export default function ScoreBadge({
  score,
  threshold = 70,
  className,
  size = "sm",
  showNA = true,
  title,
}: {
  score: number | null | undefined;
  threshold?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
  showNA?: boolean; // si es false y score es null, no renderiza nada
  title?: string;
}) {
  if (score === null || score === undefined) {
    if (!showNA) return null;
    return (
      <span
        className={[
          "inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-muted-foreground",
          size === "lg" ? "text-base" : size === "md" ? "text-sm" : "text-xs",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        title={title ?? "Sin evaluación"}
      >
        NA
      </span>
    );
  }

  const good = Number(score) >= threshold;
  const tone = good
    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
    : "bg-rose-500/10 text-rose-700 dark:text-rose-300";

  return (
    <span
      className={[
        "inline-flex items-center rounded-md px-2 py-0.5",
        size === "lg" ? "text-base" : size === "md" ? "text-sm" : "text-xs",
        tone,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      title={title ?? `Score ${score} (umbral ${threshold})`}
      aria-label={`Score ${score}`}
    >
      {score}
    </span>
  );
}
