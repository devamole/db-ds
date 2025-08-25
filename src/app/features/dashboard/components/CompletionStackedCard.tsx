"use client";

import { useEffect, useMemo, useState } from "react";
import type { DashboardFilters } from "@/features/dashboard/types";
import GraphHeader from "./GraphHeader";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

type Row = { groupKey: string; completed: number; notCompleted: number };

function buildQS(f: DashboardFilters) {
  const p = new URLSearchParams();
  p.set("start", f.start);
  p.set("end", f.end);
  p.set("granularity", f.granularity);
  if (f.userId) p.set("userId", f.userId);
  return p.toString();
}

export default function CompletionStackedCard({ filters }: { filters: DashboardFilters }) {
  const qs = useMemo(() => buildQS(filters), [filters]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    fetch(`/api/v1/stats/completion?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: Row[]) => {
        if (!mounted) return;
        setRows(data ?? []);
      })
      .catch((e: any) => mounted && setError(e?.message ?? "Error cargando completion"))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [qs]);

  const chartData = useMemo(
    () =>
      rows.map((r) => ({
        x: r.groupKey,
        completed: r.completed,
        notCompleted: r.notCompleted,
        total: r.completed + r.notCompleted,
      })),
    [rows]
  );

  return (
    <div className="rounded-xl border p-4">
      <GraphHeader
        title="Completed vs Not"
        subtitle="Se considera completed cuando hay al menos un “morning” y un “update”."
        info="Conteos por periodo de ciclos completados vs no completados."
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
          ) : chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No hay datos para el rango seleccionado.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="x" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                <Tooltip
                  cursor={{ opacity: 0.08 }}
                  formatter={(value: any, name: string) => [String(value), name]}
                  labelFormatter={(label, payload: readonly any[]) => {
                    const t = payload?.[0]?.payload?.total ?? 0;
                    return `${label} · Total ${t}`;
                  }}
                />
                <Legend verticalAlign="top" height={24} />
                <Bar dataKey="completed" stackId="a" name="Completed" fill="currentColor" />
                <Bar dataKey="notCompleted" stackId="a" name="Not completed" fill="currentColor" fillOpacity={0.35} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
