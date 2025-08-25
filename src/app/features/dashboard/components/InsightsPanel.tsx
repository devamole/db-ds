"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardFilters } from "@/features/dashboard/types";
import SuggestionChips from "./SuggestionChips";

type InsightResponse = {
  summary: string;
  bullets: string[];
  topReasons: Array<{ code: string; share: number }>;
  recommendations: string[];
  meta?: { provider?: string; model?: string; generatedAt?: string };
};

type ComplianceRow = { groupKey: string; met: number; denom: number };
type ReasonTaxonomyRow = { code: string; count: number };
type TimeRow = { n_ltd: number; avg_ltd: number | null };
type WorkloadRow = { cycles: number; avg_points: number | null };

function qsFromFilters(f: DashboardFilters, keys?: (keyof DashboardFilters)[]) {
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
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function percent(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

export default function InsightsPanel({ filters }: { filters: DashboardFilters }) {
  const router = useRouter();
  const qs = useMemo(() => qsFromFilters(filters), [filters]);
  const qsNoThresh = useMemo(
    () => qsFromFilters(filters, ["start", "end", "granularity", "userId"]),
    [filters]
  );

  const [loading, setLoading] = useState(true);
  const [insight, setInsight] = useState<InsightResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const computeFallback = useCallback(async (): Promise<InsightResponse> => {
    const [cRows, rTax, tRows, wlRows] = await Promise.all([
      fetch(`/api/v1/stats/compliance?${qs}`).then((r) => r.json()) as Promise<ComplianceRow[]>,
      fetch(`/api/stats/reasons-taxonomy?${qsNoThresh}`).then((r) => r.json()) as Promise<
        ReasonTaxonomyRow[]
      >,
      fetch(`/api/v1/stats/time?${qsNoThresh}`).then((r) => r.json()) as Promise<TimeRow[]>,
      fetch(`/api/stats/workload?${qs}`).then((r) => r.json()) as Promise<WorkloadRow[]>,
    ]);

    const met = cRows.reduce((s, x) => s + (Number(x.met) || 0), 0);
    const denom = cRows.reduce((s, x) => s + (Number(x.denom) || 0), 0);
    const rate = denom > 0 ? met / denom : 0;

    const totalReasons = rTax.reduce((s, r) => s + (r.count || 0), 0);
    const top3 = [...rTax].sort((a, b) => b.count - a.count).slice(0, 3);
    const topReasons = top3.map((r) => ({
      code: r.code,
      share: totalReasons > 0 ? r.count / totalReasons : 0,
    }));

    const ltdSum = tRows.reduce((s, r) => s + (r.avg_ltd ? r.avg_ltd * (r.n_ltd || 0) : 0), 0);
    const ltdDen = tRows.reduce((s, r) => s + (r.n_ltd || 0), 0);
    const avgLTD = ltdDen > 0 ? ltdSum / ltdDen : 0;

    const wlSum = wlRows.reduce((s, r) => s + ((r.avg_points || 0) * (r.cycles || 0)), 0);
    const wlDen = wlRows.reduce((s, r) => s + (r.cycles || 0), 0);
    const avgWL = wlDen > 0 ? wlSum / wlDen : 0;

    const summary =
      denom === 0
        ? "Sin suficientes ciclos en el periodo seleccionado."
        : `Cumplimiento: ${percent(rate)} (score ≥ ${filters.threshold}). Lead time prom.: ${formatDurationSecs(
            avgLTD
          )}. Carga prom.: ${avgWL.toFixed(1)} pts.`;

    const bullets = [
      `Cumplimiento agregado: ${percent(rate)} (${met}/${denom}).`,
      top3[0]
        ? `Motivo dominante: ${top3[0].code} (${percent(topReasons[0].share)} de las razones).`
        : "Sin motivos destacados.",
      `Lead time promedio: ${formatDurationSecs(avgLTD)}.`,
      `Workload promedio del plan: ${avgWL.toFixed(1)} pts.`,
    ];

    const recommendations: string[] = [];
    if (top3.find((t) => t.code === "overcommitment")) {
      recommendations.push("Balancea la carga diaria (reduce tareas L/XL o parte en subtareas).");
    }
    if (top3.find((t) => t.code === "tooling_issues")) {
      recommendations.push("Reduce fricción en la entrega de updates (mejoras de herramienta/proceso).");
    }
    if (avgLTD > 8 * 3600) {
      recommendations.push("Define un SLA de cierre y automatiza recordatorios para acortarlo (<8h).");
    }
    if (recommendations.length === 0) {
      recommendations.push("Revisa casos atípicos en la tabla para identificar patrones por usuario/fecha.");
    }

    return {
      summary,
      bullets,
      topReasons,
      recommendations,
      meta: { provider: "deterministic-fallback", generatedAt: new Date().toISOString() },
    };
  }, [qs, qsNoThresh, filters.threshold]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setInsight(null);

    (async () => {
      try {
        const res = await fetch(`/api/v1/insights/summary?${qs}`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as InsightResponse;
        if (mounted) setInsight(data);
      } catch (e: any) {
        try {
          const fb = await computeFallback();
          if (mounted) setInsight(fb);
        } catch (e2: any) {
          if (mounted) setError(e2?.message ?? "No se pudo generar un resumen.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [qs, computeFallback]);

  const suggestions = useMemo(() => {
    const list: Array<{ label: string; patch: Record<string, string | number | null> }> = [];
    if (filters.granularity !== "weekly") list.push({ label: "Ver por semana", patch: { granularity: "weekly" } });
    if (filters.granularity !== "monthly") list.push({ label: "Ver por mes", patch: { granularity: "monthly" } });
    if (filters.threshold <= 90) list.push({ label: "Subir umbral +10", patch: { threshold: Math.min(100, filters.threshold + 10) } });
    if (filters.threshold >= 10) list.push({ label: "Bajar umbral −10", patch: { threshold: Math.max(0, filters.threshold - 10) } });
    if (filters.denominator === "completed") list.push({ label: "Ver % sobre todos", patch: { denominator: "all" } });
    else list.push({ label: "Ver % solo completados", patch: { denominator: "completed" } });

    const toYMD = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const today = new Date();
    const mk = (days: number) => {
      const s = new Date(today);
      s.setDate(today.getDate() - (days - 1));
      return { start: toYMD(s), end: toYMD(today) };
    };
    list.push({ label: "Últimos 7 días", patch: mk(7) });
    list.push({ label: "Últimos 30 días", patch: mk(30) });
    return list;
  }, [filters]);

  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-muted-foreground">Insights</h3>
          <p className="text-xs text-muted-foreground">Interpretación del periodo seleccionado</p>
        </div>
        <button
          onClick={() => router.refresh()}
          className="rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
        >
          Refrescar
        </button>
      </div>

      {loading && <div className="h-36 w-full animate-pulse rounded-md bg-muted" />}

      {!loading && error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <p className="font-medium">No se pudieron generar insights</p>
          <p className="text-muted-foreground">{error}</p>
        </div>
      )}

      {!loading && !error && insight && (
        <>
          <p className="mb-3 text-sm">{insight.summary}</p>

          {insight.bullets?.length > 0 && (
            <ul className="mb-3 list-disc pl-5 text-sm">
              {insight.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          )}

          {insight.topReasons?.length > 0 && (
            <div className="mb-3 text-xs text-muted-foreground">
              <span className="font-medium">Top reasons: </span>
              {insight.topReasons
                .map((r) => `${r.code} (${(r.share * 100).toFixed(1)}%)`)
                .join(" · ")}
            </div>
          )}

          {insight.recommendations?.length > 0 && (
            <div className="mb-3">
              <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Recomendaciones</h4>
              <ul className="list-disc pl-5 text-sm">
                {insight.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          <SuggestionChips items={suggestions} />
          <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              Umbral: <b>{filters.threshold}</b> · Denominador: <b>{filters.denominator}</b>
            </span>
            <span>
              {insight.meta?.provider
                ? `Origen: ${insight.meta.provider}${insight.meta.model ? ` · ${insight.meta.model}` : ""}`
                : "Origen: datos agregados"}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
