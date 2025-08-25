"use client";

import { useEffect, useMemo, useState } from "react";
import type { DashboardFilters } from "@/features/dashboard/types";
import GraphHeader from "./GraphHeader";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

type Row = {
  groupKey: string;
  cycles: number;
  avg_points: number | null;
  compliance_over_all: number | null; // 0..1
};

function buildQS(f: DashboardFilters) {
  const p = new URLSearchParams();
  p.set("start", f.start);
  p.set("end", f.end);
  p.set("granularity", f.granularity);
  p.set("threshold", String(f.threshold));
  if (f.userId) p.set("userId", f.userId);
  return p.toString();
}

export default function WorkloadTrendCard({ filters }: { filters: DashboardFilters }) {
  const qs = useMemo(() => buildQS(filters), [filters]);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    fetch(`/api/stats/workload?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: Row[]) => {
        if (!mounted) return;
        setRows(data ?? []);
      })
      .catch((e: any) => mounted && setError(e?.message ?? "Error cargando workload"))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [qs]);

  const data = useMemo(
    () =>
      rows.map((r) => ({
        x: r.groupKey,
        workload: r.avg_points == null ? null : Number(r.avg_points.toFixed(2)),
        compliance: r.compliance_over_all == null ? null : Number((r.compliance_over_all * 100).toFixed(1)),
      })),
    [rows]
  );

  return (
    <div className="rounded-xl border p-4">
      <GraphHeader
        title="Workload & Compliance"
        subtitle={`Threshold ${filters.threshold} (sobre todos los ciclos)`}
        info="Promedio de puntos del plan y % de cumplimiento en el mismo periodo."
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
              <ComposedChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="x" tickLine={false} axisLine={false} />
                <YAxis
                  yAxisId="left"
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  label={{ value: "Pts", position: "insideLeft", angle: -90 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                  label={{ value: "%", position: "insideRight", angle: -90 }}
                />
                <Tooltip
                  cursor={{ opacity: 0.08 }}
                  formatter={(value, name) => {
                    if (name === "workload") return [`${value} pts`, "Workload"];
                    if (name === "compliance") return [`${value}%`, "Compliance"];
                    return [String(value), name];
                  }}
                />
                <Legend verticalAlign="top" height={24} />
                <Bar yAxisId="left" dataKey="workload" name="Workload" fill="currentColor" />
                <Line yAxisId="right" type="monotone" dataKey="compliance" name="Compliance" stroke="currentColor" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
