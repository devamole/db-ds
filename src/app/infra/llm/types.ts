export type Granularity = "daily" | "weekly" | "monthly";
export type Denominator = "completed" | "all";

export type ComplianceRow = {
  groupKey: string;               // YYYY-MM-DD | YYYY-Www | YYYY-MM
  complianceRate: number | null;  // 0..1
  met: number;
  denom: number;
  completedCycles: number;
};

export type CompletionRow = {
  groupKey: string;
  completed: number;
  notCompleted: number;
};

export type ReasonRow = {
  reason: string;                 // missing_morning | missing_update | low_score | needs_followup | other
  count: number;
};

/** Filtros vigentes del dashboard (para contexto del LLM). */
export type InsightFilters = {
  start: string;                  // YYYY-MM-DD
  end: string;                    // YYYY-MM-DD
  granularity: Granularity;
  threshold: number;
  denominator: Denominator;
  userId?: string | null;
};

/** Payload de datos agregados que la IA debe interpretar. */
export type InsightStats = {
  compliance: ComplianceRow[];
  completion?: CompletionRow[];
  reasons: ReasonRow[];
};

/** Petición de insights. */
export type InsightRequest = {
  filters: InsightFilters;
  stats: InsightStats;
  locale?: string;                // p.ej., "es-CO"
  tz?: string;                    // p.ej., "America/Bogota"
};

/** Respuesta estandarizada de insights. */
export type InsightResponse = {
  summary: string; // 1-3 frases, conciso y accionable
  bullets: string[]; // 2-5 puntos clave
  topReasons: Array<{ code: string; share: number }>; // share = 0..1
  recommendations: string[]; // acciones específicas
  meta?: { provider?: string; model?: string; generatedAt?: string; inputHash?: string };
};

/** Interfaz mínima que deben implementar los adapters. */
export interface LlmAdapter {
  generateInsights(req: InsightRequest): Promise<InsightResponse>;
}
