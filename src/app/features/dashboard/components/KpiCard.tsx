// Presentational (Server o Client Safe)
export default function KpiCard(props: {
  title: string;
  value: string;          // ya formateado
  sublabel?: string;      // texto pequeño bajo el valor
  tooltip?: string;       // explicación corta
  deltaPct?: number;      // variación porcentual (positivo/negativo)
}) {
  const { title, value, sublabel, tooltip, deltaPct } = props;
  const deltaSign = typeof deltaPct === "number" ? (deltaPct > 0 ? "+" : deltaPct < 0 ? "−" : "") : "";
  const deltaColor =
    typeof deltaPct !== "number"
      ? ""
      : deltaPct > 0
      ? "text-emerald-600 dark:text-emerald-400"
      : deltaPct < 0
      ? "text-rose-600 dark:text-rose-400"
      : "text-muted-foreground";

  return (
    <div className="rounded-xl border p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        {tooltip ? (
          <span
            className="cursor-help text-xs text-muted-foreground"
            title={tooltip}
            aria-label={tooltip}
          >
            ℹ︎
          </span>
        ) : null}
      </div>
      <div className="flex items-baseline gap-3">
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
        {typeof deltaPct === "number" && (
          <div className={`text-sm ${deltaColor}`}>
            {deltaSign}
            {Math.abs(deltaPct).toFixed(1)}%
          </div>
        )}
      </div>
      {sublabel ? <div className="mt-1 text-xs text-muted-foreground">{sublabel}</div> : null}
    </div>
  );
}
