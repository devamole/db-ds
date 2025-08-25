"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useDashboardFilters } from "@/features/dashboard/hooks/useDashboardFilters";

export default function TopFilters() {
  const router = useRouter();
  const {
    filters,
    setRange,
    setGranularity,
    setThreshold,
    setDenominator,
    setUserId,
    clear,
  } = useDashboardFilters();

  const defaults = useMemo(() => {
    const today = new Date();
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
    const start = new Date();
    start.setDate(today.getDate() - 13); // últimos 14 días
    return { start: fmt(start), end: fmt(today) };
  }, []);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 md:flex-row md:items-end md:gap-4">
      {/* Rango de fechas */}
      <div className="flex items-end gap-2">
        <div className="flex flex-col">
          <label className="text-xs text-muted-foreground">Inicio</label>
          <input
            type="date"
            className="h-10 rounded-md border bg-background px-2"
            value={filters.start}
            onChange={(e) => setRange(e.target.value, filters.end)}
          />
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-muted-foreground">Fin</label>
          <input
            type="date"
            className="h-10 rounded-md border bg-background px-2"
            value={filters.end}
            onChange={(e) => setRange(filters.start, e.target.value)}
          />
        </div>
      </div>

      {/* Granularidad */}
      <div className="flex flex-col">
        <label className="text-xs text-muted-foreground">Granularidad</label>
        <div className="inline-flex overflow-hidden rounded-md border">
          {(["daily", "weekly", "monthly"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGranularity(g)}
              className={[
                "h-10 px-3 text-sm",
                filters.granularity === g ? "bg-primary text-primary-foreground" : "bg-background hover:bg-accent",
                "border-r last:border-r-0",
              ].join(" ")}
              aria-pressed={filters.granularity === g}
            >
              {g === "daily" ? "Diario" : g === "weekly" ? "Semanal" : "Mensual"}
            </button>
          ))}
        </div>
      </div>

      {/* Umbral */}
      <div className="flex flex-col">
        <label className="text-xs text-muted-foreground">Threshold (score ≥)</label>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={filters.threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
          />
          <input
            type="number"
            min={0}
            max={100}
            className="h-10 w-16 rounded-md border bg-background px-2 text-right"
            value={filters.threshold}
            onChange={(e) => setThreshold(Number(e.target.value || 0))}
          />
        </div>
      </div>

      {/* Denominador */}
      <div className="flex flex-col">
        <label className="text-xs text-muted-foreground">Denominador</label>
        <select
          className="h-10 rounded-md border bg-background px-2"
          value={filters.denominator}
          onChange={(e) => setDenominator(e.target.value as any)}
        >
          <option value="completed">Completed</option>
          <option value="all">Todos</option>
        </select>
      </div>

      {/* Usuario (opcional) */}
      <div className="flex flex-col">
        <label className="text-xs text-muted-foreground">Usuario (userId)</label>
        <input
          placeholder="u_123..."
          className="h-10 w-44 rounded-md border bg-background px-2"
          value={filters.userId ?? ""}
          onChange={(e) => setUserId(e.target.value || null)}
        />
      </div>

      {/* Acciones */}
      <div className="ml-auto flex gap-2">
        <button
          type="button"
          className="h-10 rounded-md border px-3 hover:bg-accent hover:text-accent-foreground"
          onClick={() => {
            clear();
          }}
          title="Restaurar valores por defecto"
        >
          Limpiar
        </button>
        <button
          type="button"
          className="h-10 rounded-md bg-primary px-3 text-primary-foreground hover:opacity-90"
          onClick={() => router.refresh()}
          title="Forzar refresco de datos"
        >
          Refrescar
        </button>
      </div>
    </div>
  );
}
