"use client";

import { useEffect, useMemo, useState } from "react";
import KpiCard from "./KpiCard";
import type { DashboardFilters } from "@/features/dashboard/types";

/* Tipos de respuestas (contratos de tus endpoints) */
type ComplianceRow = {
  groupKey: string;
  complianceRate: number | null; // 0..1
  met: number;
  denom: number;
  completedCycles: number;
};
type CompletionRow = { groupKey: string; completed: number; notCompleted: number };
type ReasonTaxonomyRow = { code: string; count: number; avg_conf: number | null };
type TimeRow = {
  groupKey: string;
  n_ttp: number;
  avg_ttp: number | null;
  n_ttu: number;
  avg_ttu: number | null;
  n_ltd: number;
  avg_ltd: number | null;
};
type WorkloadRow = {
  groupKey: string;
  cycles: number;
  avg_points: number | null;
  compliance_over_all: number | null;
  high_load: number;
  completed: number;
  met: number;
};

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

function buildQS(f: DashboardFilters, keys?: (keyof DashboardFilters)[]) {
  const use = keys ?? ["start", "end", "granularity", "threshold", "denominator", "userId"];
  const p = new URLSearchParams();
  if (use.includes("start")) p.set("start", f.start);
  if (use.includes("end")) p.set("end", f.end);
  if (use.includes("granularity")) p.set("granularity", f.granularity);
  if (use.includes("threshold")) p.set("threshold", String(f.threshold));
  if (use.includes("denominator")) p.set("denominator", f.denominator);
  if (use.includes("userId") && f.userId) p.set("userId", f.userId);
  return p.toString();
}

function formatDurationSecs(s: number | null | undefined): string {
  if (!s || s <= 0) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export default function KpiGrid({ filters }: { filters: DashboardFilters }) {
  const qsAll = useMemo(() => buildQS(filters), [filters]);
  const qsNoThresh = useMemo(() => buildQS(filters, ["start", "end", "granularity", "userId"]), [filters]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [compliance, setCompliance] = useState<ComplianceRow[]>([]);
  const [completion, setCompletion] = useState<CompletionRow[]>([]);
  const [reasons, setReasons] = useState<ReasonTaxonomyRow[]>([]);
  const [timeRows, setTimeRows] = useState<TimeRow[]>([]);
  const [workload, setWorkload] = useState<WorkloadRow[]>([]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    const run = async () => {
      try {
        const [c1, c2, rtx, t, wl] = await Promise.all([
          fetch(`/api/v1/stats/compliance?${qsAll}`).then((r) => r.json()),
          fetch(`/api/v1/stats/completion?${qsAll}`).then((r) => r.json()),
          fetch(`/api/stats/reasons-taxonomy?${qsNoThresh}`).then((r) => r.json()),
          fetch(`/api/v1/stats/time?${qsNoThresh}`).then((r) => r.json()),
          fetch(`/api/stats/workload?${qsAll}`).then((r) => r.json()),
        ]);
        if (!mounted) return;
        setCompliance(c1 as ComplianceRow[]);
        setCompletion(c2 as CompletionRow[]);
        setReasons((rtx as ReasonTaxonomyRow[]).sort((a, b) => b.count - a.count));
        setTimeRows(t as TimeRow[]);
        setWorkload(wl as WorkloadRow[]);
      } catch (e: any) {
        if (mounted) setError(e?.message ?? "Error cargando KPIs");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, [qsAll, qsNoThresh]);

  const totals = useMemo(() => {
    // Compliance
    const met = compliance.reduce((s, x) => s + (Number(x.met) || 0), 0);
    const denom = compliance.reduce((s, x) => s + (Number(x.denom) || 0), 0);
    const complRate = denom > 0 ? met / denom : null;

    // Completion
    const comp = completion.reduce((s, x) => s + (Number(x.completed) || 0), 0);
    const notc = completion.reduce((s, x) => s + (Number(x.notCompleted) || 0), 0);
    const completionRate = comp + notc > 0 ? comp / (comp + notc) : null;

    // Top reason
    const totalReasons = reasons.reduce((s, r) => s + (r.count || 0), 0);
    const topReasonCode = reasons[0]?.code ?? "—";
    const topReasonShare =
      totalReasons > 0 && reasons[0] ? (reasons[0].count / totalReasons) * 100 : null;

    // Avg Lead Time (ponderado por n_ltd)
    const ltdSum = timeRows.reduce((s, r) => s + (r.avg_ltd ? r.avg_ltd * (r.n_ltd || 0) : 0), 0);
    const ltdDen = timeRows.reduce((s, r) => s + (r.n_ltd || 0), 0);
    const avgLeadTimeSec = ltdDen > 0 ? ltdSum / ltdDen : null;

    // Avg Workload (ponderado por cycles)
    const wlSum = workload.reduce((s, r) => s + ((r.avg_points || 0) * (r.cycles || 0)), 0);
    const wlDen = workload.reduce((s, r) => s + (r.cycles || 0), 0);
    const avgWorkload = wlDen > 0 ? wlSum / wlDen : null;

    return {
      complianceRate: complRate,
      met,
      denom,
      completed: comp,
      notCompleted: notc,
      completionRate,
      topReasonCode,
      topReasonShare,
      avgLeadTimeSec,
      avgWorkload,
    };
  }, [compliance, completion, reasons, timeRows, workload]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
      <KpiCard
        title="Compliance"
        value={
          loading
            ? "—"
            : totals.complianceRate === null
            ? "NA"
            : `${(totals.complianceRate * 100).toFixed(1)}%`
        }
        sublabel={
          loading ? "Calculando…" : `${totals.met}/${totals.denom} ciclos ≥ threshold`
        }
        tooltip="Porcentaje de ciclos (según denominador) con score ≥ threshold."
      />

      <KpiCard
        title="Completion"
        value={
          loading
            ? "—"
            : totals.completionRate === null
            ? "NA"
            : `${(totals.completionRate * 100).toFixed(1)}%`
        }
        sublabel={
          loading ? "Calculando…" : `${totals.completed}/${totals.completed + totals.notCompleted} morning+update`
        }
        tooltip="Ciclos con ≥1 'morning' y ≥1 'update' en el periodo."
      />

      <KpiCard
        title="Ciclos completados"
        value={loading ? "—" : String(totals.completed)}
        sublabel={loading ? "" : `${totals.notCompleted} no completados`}
        tooltip="Conteo simple de ciclos con morning+update."
      />

      <KpiCard
        title="Top reason"
        value={loading ? "—" : REASON_LABEL[totals.topReasonCode] ?? totals.topReasonCode}
        sublabel={
          loading
            ? ""
            : totals.topReasonShare == null
            ? ""
            : `${totals.topReasonShare.toFixed(1)}% de las razones`
        }
        tooltip="Taxonomía multi-etiqueta de causas; se muestra la más frecuente."
      />

      <KpiCard
        title="Avg Lead Time"
        value={loading ? "—" : formatDurationSecs(totals.avgLeadTimeSec)}
        sublabel="Cierre desde morning_prompt"
        tooltip="Promedio ponderado de (closed_at - morning_prompt_at) en el rango."
      />

      <KpiCard
        title="Avg Workload"
        value={
          loading ? "—" : totals.avgWorkload == null ? "NA" : totals.avgWorkload.toFixed(1)
        }
        sublabel="Puntos por plan (prom.)"
        tooltip="Promedio ponderado de puntos de carga del plan."
      />

      {error && (
        <div className="sm:col-span-2 xl:col-span-6 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <span className="font-medium">Error: </span>
          <span className="text-muted-foreground">{error}</span>
        </div>
      )}
    </div>
  );
}
