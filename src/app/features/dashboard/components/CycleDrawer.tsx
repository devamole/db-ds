"use client";

import { useEffect, useMemo, useState } from "react";
import DefinitionPopover from "./DefinitionPopover";

type TaskRow = {
  id: number;
  pos: number;
  text: string;
  est_complexity: "XS" | "S" | "M" | "L" | "XL";
  est_points: number;
  source: "heuristic" | "llm";
  created_at: number;
};

type ReasonRow = {
  code: string;
  confidence: number;
  source: "heuristic" | "llm" | "manual";
  message_id: number | null;
  model_version: string | null;
  created_at: number;
  raw?: string | null;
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

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px]">
      {children}
    </span>
  );
}

export default function CycleDrawer({
  dailyId,
  open,
  onClose,
}: {
  dailyId: number;
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"tasks" | "reasons">("tasks");
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [reasons, setReasons] = useState<ReasonRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [includeRaw, setIncludeRaw] = useState(false);

  const reasonsUrl = useMemo(
    () => `/api/v1/days/${dailyId}/reasons?includeRaw=${includeRaw ? "1" : "0"}`,
    [dailyId, includeRaw]
  );

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setLoading(true);
    setError(null);

    const run = async () => {
      try {
        const [t, r] = await Promise.all([
          fetch(`/api/v1/days/${dailyId}/tasks`).then((x) => x.json()),
          fetch(reasonsUrl).then((x) => x.json()),
        ]);
        if (!mounted) return;
        setTasks(t as TaskRow[]);
        setReasons((r as ReasonRow[]).sort((a, b) => b.confidence - a.confidence));
      } catch (e: any) {
        if (mounted) setError(e?.message ?? "Error cargando datos del ciclo");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, [open, dailyId, reasonsUrl]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Detalle del ciclo"
    >
      {/* backdrop */}
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />

      {/* panel */}
      <div className="ml-auto h-full w-full max-w-xl overflow-y-auto bg-background shadow-xl">
        <div className="flex items-center justify-between border-b p-4">
          <div>
            <h3 className="text-sm font-medium">Ciclo #{dailyId}</h3>
            <p className="text-xs text-muted-foreground">
              Detalles de tareas y razones
            </p>
          </div>
          <button
            className="rounded-md border px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        {/* tabs */}
        <div className="flex gap-1 border-b px-4">
          {(["tasks", "reasons"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={[
                "px-3 py-2 text-sm",
                tab === t ? "border-b-2 border-foreground font-medium" : "text-muted-foreground",
              ].join(" ")}
              aria-pressed={tab === t}
            >
              {t === "tasks" ? "Tareas" : "Razones"}
            </button>
          ))}
        </div>

        {/* content */}
        <div className="p-4">
          {loading && <div className="h-20 w-full animate-pulse rounded-md bg-muted" />}

          {!loading && error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
              <p className="font-medium">No se pudo cargar el ciclo</p>
              <p className="text-muted-foreground">{error}</p>
            </div>
          )}

          {!loading && !error && tab === "tasks" && (
            <div className="space-y-3">
              <div className="mb-2 flex items-center justify-between">
                <DefinitionPopover
                  terms={[
                    { name: "est_points", definition: "Puntos estimados de carga (XS=1, S=2, M=3, L=5, XL=8)." },
                    { name: "est_complexity", definition: "Complejidad percibida de la tarea." },
                  ]}
                />
                <span className="text-xs text-muted-foreground">
                  {tasks.length} tareas
                </span>
              </div>

              {tasks.length === 0 ? (
                <div className="rounded-md border p-3 text-sm text-muted-foreground">
                  No se registraron tareas en este ciclo.
                </div>
              ) : (
                <ul className="space-y-2">
                  {tasks.map((t) => (
                    <li key={t.id} className="rounded-md border p-3">
                      <div className="mb-1 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge>#{t.pos}</Badge>
                          <Badge>{t.est_complexity}</Badge>
                          <Badge>{t.est_points} pts</Badge>
                        </div>
                        <Badge>{t.source}</Badge>
                      </div>
                      <p className="text-sm">{t.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {!loading && !error && tab === "reasons" && (
            <div className="space-y-3">
              <div className="mb-2 flex items-center justify-between">
                <DefinitionPopover
                  terms={[
                    { name: "Taxonomía", definition: "Etiquetas normalizadas de causa; puede haber múltiples por ciclo." },
                    { name: "Confianza", definition: "Probabilidad del clasificador (0..1)." },
                  ]}
                />
                <div className="flex items-center gap-2">
                  <label className="text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      className="mr-1 align-middle"
                      checked={includeRaw}
                      onChange={(e) => setIncludeRaw(e.target.checked)}
                    />
                    Incluir raw
                  </label>
                </div>
              </div>

              {reasons.length === 0 ? (
                <div className="rounded-md border p-3 text-sm text-muted-foreground">
                  No hay razones registradas para este ciclo.
                </div>
              ) : (
                <ul className="space-y-2">
                  {reasons.map((r, i) => (
                    <li key={`${r.code}-${i}`} className="rounded-md border p-3">
                      <div className="mb-1 flex items-center justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge>{REASON_LABEL[r.code] ?? r.code}</Badge>
                          <Badge>conf {(r.confidence * 100).toFixed(0)}%</Badge>
                          <Badge>{r.source}</Badge>
                          {r.model_version && <Badge>v{r.model_version}</Badge>}
                          {r.message_id != null && <Badge>msg #{r.message_id}</Badge>}
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {r.created_at ? new Date(r.created_at * 1000).toLocaleString() : ""}
                        </span>
                      </div>
                      {r.raw && (
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {r.raw}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
