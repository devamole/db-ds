export const DEFAULT_THRESHOLD = 70;
export const DEFAULT_DENOMINATOR = "completed" as const;
export const DEFAULT_GRANULARITY = "daily" as const;
export const DEFAULT_TIMEZONE = "America/Bogota";

/** Tipos canónicos */
export type Granularity = "daily" | "weekly" | "monthly";
export type Denominator = "completed" | "all";
export type ReasonCode = "missing_morning" | "missing_update" | "low_score" | "needs_followup" | "other";

/** Etiquetas user-facing para razones */
export const REASON_LABEL: Record<ReasonCode, string> = {
  missing_morning: "Faltó morning",
  missing_update: "Faltó update",
  low_score: "Score bajo",
  needs_followup: "Requirió follow-up",
  other: "Otro",
};

/** Bins sugeridos para distribución de scores (inclusive del extremo inferior). */
export const SCORE_BINS = [0, 20, 40, 60, 70, 80, 90, 100] as const;

/** Paleta base neutra + acentos (usa tokens CSS; los componentes usan currentColor). */
export const THEME_COLORS = {
  positive: { light: "#10B981", dark: "#34D399" }, // emerald
  negative: { light: "#EF4444", dark: "#F87171" }, // red
  warning: { light: "#F59E0B", dark: "#FBBF24" },  // amber
  info: { light: "#3B82F6", dark: "#60A5FA" },     // blue
  neutral: { light: "#6B7280", dark: "#9CA3AF" },  // gray
};

/** Presets rápidos de rango (días hacia atrás, incluyendo hoy). */
export const DATE_PRESETS = [
  { key: "7d", label: "Últimos 7 días", days: 7 },
  { key: "14d", label: "Últimos 14 días", days: 14 },
  { key: "30d", label: "Últimos 30 días", days: 30 },
] as const;

/** Límites razonables para puntos en gráficas (performance). */
export const MAX_POINTS_PER_SERIES = 400;

/** Nombres de métricas/KPIs estandarizados (evita strings mágicos sueltos). */
export const KPI = {
  COMPLIANCE_RATE: "compliance_rate",
  COMPLETION_RATE: "completion_rate",
  COMPLETED: "completed",
  NOT_COMPLETED: "not_completed",
} as const;
