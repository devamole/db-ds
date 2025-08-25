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
  ReferenceLine,
} from "recharts";

type Row = {
  groupKey: string;
  complianceRate: number | null;
  met: number;
  denom: number;
  completedCycles: number;
};

function buildQS(f: DashboardFilters) {
  const p = new URLSearchParams();
  p.set("start", f.start);
  p.set("end", f.end);
  p.set("granularity", f.granularity);
  p.set("threshold", String(f.threshold));
  p.set("denominator", f.denominator);
  if (f.userId) p.set("userId", f.userId);
  return p.toString();
}

export default function ComplianceTrendCard({ filters }: { filters: DashboardFilters }) {
  const qs = useMemo(() => buildQS(filters), [filters]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    fetch(`/api/v1/stats/compliance?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: Row[]) => {
        if (!mounted) return;
        setRows(data ?? []);
      })
      .catch((e: any) => mounted && setError(e?.message ?? "Error cargando compliance"))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [qs]);

  const chartData = useMemo(
    () =>
      rows.map((r) => ({
        x: r.groupKey,
        y: r.complianceRate === null ? null : Number((r.complianceRate * 100).toFixed(2)),
        met: r.met,
        denom: r.denom,
      })),
    [rows]
  );

  return (
    <div className="rounded-xl border p-4">
      <GraphHeader
        title="Compliance (%)"
        subtitle={`Score ≥ ${filters.threshold} • Denominador: ${filters.denominator}`}
        info="Porcentaje de ciclos (según denominador) cuyo score supera el umbral."
      />

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <span className="font-medium">Error: </span>
          <span className="text-muted-foreground">{error}</span>
        </div>
      )}

      {!error && (
        <div className="h-80 w-full">
          {loading ? (
            <div className="h-full w-full animate-pulse rounded-lg bg-muted" />
          ) : chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No hay datos para el rango seleccionado.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 12, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="x" tickLine={false} axisLine={false} />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip
                  cursor={{ opacity: 0.08 }}
                  formatter={(value, name, payload: any) => {
                    if (name === "y") return [`${value as number}%`, "Compliance"];
                    return [String(value), name];
                  }}
                  labelFormatter={(label, payload: any) => {
                    const p = Array.isArray(payload) ? payload[0]?.payload : undefined;
                    const ratio = p ? `${p.met}/${p.denom}` : "";
                    return `${label} · ${ratio}`;
                  }}
                />
                <ReferenceLine y={filters.threshold} strokeOpacity={0.15} strokeDasharray="3 3" />
                <Area
                  type="monotone"
                  dataKey="y"
                  name="Compliance"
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
