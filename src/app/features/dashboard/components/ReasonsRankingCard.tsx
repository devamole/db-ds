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
} from "recharts";

type Row = { code: string; count: number; avg_conf: number | null };

const REASON_LABEL: Record<string, string> = {
  impediment: "Impedimento",
  blocked_dependency: "Bloqueo dep.",
  scope_change: "Cambio de alcance",
  overcommitment: "Sobrecompromiso",
  unknown_tech: "Tecnología desconocida",
  tech_debt: "Deuda técnica",
  requirements_clarity: "Requisitos poco claros",
  tooling_issues: "Problemas de herramientas",
  major_incident: "Incidente mayor",
  meetings_overload: "Exceso de reuniones",
  health_issue: "Salud",
  personal_emergency: "Emergencia personal",
  other: "Otro",
};

function buildQS(f: DashboardFilters) {
  const p = new URLSearchParams();
  p.set("start", f.start);
  p.set("end", f.end);
  if (f.userId) p.set("userId", f.userId);
  return p.toString();
}

export default function ReasonsRankingCard({ filters }: { filters: DashboardFilters }) {
  const qs = useMemo(() => buildQS(filters), [filters]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    fetch(`/api/stats/reasons-taxonomy?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: Row[]) => {
        if (!mounted) return;
        setRows((data ?? []).sort((a, b) => b.count - a.count));
      })
      .catch((e: any) => mounted && setError(e?.message ?? "Error cargando reasons"))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [qs]);

  const chartData = useMemo(
    () =>
      rows.map((r) => ({
        name: REASON_LABEL[r.code] ?? r.code,
        value: r.count,
        conf: r.avg_conf ?? 0,
      })),
    [rows]
  );

  const total = useMemo(
    () => rows.reduce((s, r) => s + (Number(r.count) || 0), 0),
    [rows]
  );

  return (
    <div className="rounded-xl border p-4">
      <GraphHeader
        title="Reasons (taxonomy)"
        subtitle="Ranking de causas multi-etiqueta (con confianza promedio)"
        info="Etiquetas con evidencia heurística/LLM; se agrupan por periodo."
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
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 8, right: 12, left: 12, bottom: 8 }}
              >
                <CartesianGrid horizontal={false} strokeOpacity={0.2} />
                <YAxis
                  dataKey="name"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={160}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ opacity: 0.08 }}
                  formatter={(value: any, name: string, p: any) => {
                    if (name === "value") return [String(value), "Casos"];
                    const conf = (p?.payload?.conf ?? 0) * 100;
                    return [`${conf.toFixed(1)}%`, "Conf. prom."];
                  }}
                  labelFormatter={(label) => {
                    const count = chartData.find((d) => d.name === label)?.value ?? 0;
                    const share = total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "—";
                    return `${label} · ${share}`;
                  }}
                />
                <Bar dataKey="value" name="Casos" fill="currentColor" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
