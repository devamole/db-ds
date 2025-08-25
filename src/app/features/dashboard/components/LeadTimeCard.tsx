"use client";

import { useEffect, useMemo, useState } from "react";
import type { DashboardFilters } from "@/features/dashboard/types";
import GraphHeader from "./GraphHeader";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

type TimeRow = {
  groupKey: string;
  n_ltd: number;
  avg_ltd: number | null; // segundos
};

function buildQS(f: DashboardFilters) {
  const p = new URLSearchParams();
  p.set("start", f.start);
  p.set("end", f.end);
  p.set("granularity", f.granularity);
  if (f.userId) p.set("userId", f.userId);
  return p.toString();
}

function fmtDuration(s: number | null | undefined): string {
  if (!s || s <= 0) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function LeadTimeCard({ filters }: { filters: DashboardFilters }) {
  const qs = useMemo(() => buildQS(filters), [filters]);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<TimeRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    fetch(`/api/v1/stats/time?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: any[]) => {
        if (!mounted) return;
        const mapped = (data ?? []).map((d) => ({
          groupKey: d.groupKey as string,
          n_ltd: Number(d.n_ltd ?? 0),
          avg_ltd: d.avg_ltd == null ? null : Number(d.avg_ltd),
        })) as TimeRow[];
        setRows(mapped);
      })
      .catch((e: any) => mounted && setError(e?.message ?? "Error cargando lead time"))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [qs]);

  const data = useMemo(
    () =>
      rows.map((r) => ({
        x: r.groupKey,
        ltdMin: r.avg_ltd == null ? null : Math.round(r.avg_ltd / 60), // minutos
      })),
    [rows]
  );

  return (
    <div className="rounded-xl border p-4">
      <GraphHeader
        title="Lead time (prom.)"
        subtitle="Tiempo de cierre desde el aviso de la mañana"
        info="Promedio de (closed_at - morning_prompt_at) por periodo, en minutos."
      />

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <span className="font-medium">Error: </span>
          <span className="text-muted-foreground">{error}</span>
        </div>
      )}

      {!error && (
        <div className="h-72 w-full">
          {loading ? (
            <div className="h-full w-full animate-pulse rounded-lg bg-muted" />
          ) : data.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No hay datos para el rango seleccionado.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="x" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  tickFormatter={(v) => `${v}m`}
                />
                <Tooltip
                  cursor={{ opacity: 0.08 }}
                  formatter={(value, name) => {
                    if (name === "ltdMin") return [`${value} min`, "Lead time"];
                    return [String(value), name];
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="ltdMin"
                  name="Lead time"
                  stroke="currentColor"
                  fill="currentColor"
                  fillOpacity={0.12}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
