"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { DashboardFilters } from "@/features/dashboard/types";
import StatePill from "./StatePill";
import ScoreBadge from "./ScoreBadge";

type Row = {
  daily_id: number;
  user_id: string;
  date: string;              // YYYY-MM-DD
  state: string;
  score: number | null;
  morning_msgs: number;
  update_msgs: number;
  followup_msgs: number;
  first_morning_at: number | null;   // epoch sec
  first_update_at: number | null;    // epoch sec
  morning_prompt_at: number | null;  // epoch sec
  evening_prompt_at: number | null;  // epoch sec
};

function qsFromFilters(f: DashboardFilters) {
  const p = new URLSearchParams();
  p.set("start", f.start);
  p.set("end", f.end);
  if (f.userId) p.set("userId", f.userId);
  return p.toString();
}

function fmtDeltaSec(a?: number | null, b?: number | null): string {
  if (!a || !b) return "—";
  const d = Math.max(0, a - b);
  const hours = Math.floor(d / 3600);
  const mins = Math.floor((d % 3600) / 60);
  const secs = d % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export default function CyclesTable({ filters }: { filters: DashboardFilters }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const searchParams = useSearchParams();
  const preserve = useMemo(() => {
    const sp = new URLSearchParams(searchParams?.toString() ?? "");
    return sp.toString() ? `?${sp.toString()}` : "";
  }, [searchParams]);

  const qs = useMemo(() => qsFromFilters(filters), [filters]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setPage(1);

    fetch(`/api/v1/days?${qs}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return (await r.json()) as Row[];
      })
      .then((data) => {
        if (!mounted) return;
        const sorted = [...data].sort((a, b) => {
          if (a.date === b.date) return (b.daily_id ?? 0) - (a.daily_id ?? 0);
          return a.date < b.date ? 1 : -1;
        });
        setRows(sorted);
      })
      .catch((e: any) => {
        if (!mounted) return;
        setError(
          e?.message?.includes("HTTP 404")
            ? "El endpoint /api/v1/days aún no está disponible. Crea este endpoint para listar ciclos."
            : e?.message ?? "No se pudo cargar la tabla."
        );
      })
      .finally(() => mounted && setLoading(false));

    return () => {
      mounted = false;
    };
  }, [qs]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="rounded-xl border">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <h3 className="text-sm font-medium text-muted-foreground">Ciclos</h3>
          <p className="text-xs text-muted-foreground">
            {rows.length > 0 ? `${rows.length} resultados` : loading ? "Cargando…" : "Sin resultados"}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <button
            className="rounded-md border px-2 py-1 disabled:opacity-50"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            ←
          </button>
          <span className="text-xs text-muted-foreground">
            Página {page} / {totalPages}
          </span>
          <button
            className="rounded-md border px-2 py-1 disabled:opacity-50"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            →
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted/40 backdrop-blur">
            <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-left [&>th]:font-medium [&>th]:text-muted-foreground">
              <th>Fecha</th>
              <th>Usuario</th>
              <th>Estado</th>
              <th>Score</th>
              <th>AM Δ</th>
              <th>PM Δ</th>
              <th>Msgs</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody className="[&>tr]:border-b">
            {loading && (
              <tr>
                <td colSpan={8} className="px-3 py-6">
                  <div className="h-10 w-full animate-pulse rounded bg-muted" />
                </td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-sm">
                  <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3">
                    <p className="font-medium">No se pudo cargar la tabla</p>
                    <p className="text-muted-foreground">{error}</p>
                  </div>
                </td>
              </tr>
            )}

            {!loading && !error && pageRows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-muted-foreground">
                  No hay ciclos para el rango seleccionado.
                </td>
              </tr>
            )}

            {!loading &&
              !error &&
              pageRows.map((r) => {
                const amDelta = fmtDeltaSec(r.first_morning_at, r.morning_prompt_at);
                const pmDelta = fmtDeltaSec(r.first_update_at, r.evening_prompt_at);
                const msgs = r.morning_msgs + r.update_msgs + r.followup_msgs;
                return (
                  <tr key={r.daily_id} className="[&>td]:px-3 [&>td]:py-2">
                    <td className="whitespace-nowrap">{r.date}</td>
                    <td className="whitespace-nowrap">{r.user_id}</td>
                    <td>
                      <StatePill state={r.state as any} />
                    </td>
                    <td>
                      <ScoreBadge score={r.score} threshold={filters.threshold} />
                    </td>
                    <td className="whitespace-nowrap">{amDelta}</td>
                    <td className="whitespace-nowrap">{pmDelta}</td>
                    <td className="whitespace-nowrap">{msgs}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/dashboard/cycle/${r.daily_id}${preserve}`}
                          className="rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
                        >
                          Ver
                        </Link>
                        <button
                          className="rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
                          onClick={() =>
                            navigator.clipboard.writeText(
                              `${location.origin}/dashboard/cycle/${r.daily_id}${preserve}`
                            )
                          }
                        >
                          Copiar link
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
