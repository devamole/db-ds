/**
 * Utilidades de formato: fechas, números y duraciones.
 * Sin dependencias externas; usa Intl.* y tipos estrictos.
 */

export const DEFAULT_TZ = "America/Bogota";

/* =========================
 * NÚMEROS
 * =======================*/

export function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function formatInt(n: number | null | undefined, locale = "es-CO"): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
}

export function formatFloat(
  n: number | null | undefined,
  opts?: { digits?: number; locale?: string }
): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const digits = clamp(opts?.digits ?? 2, 0, 20);
  return new Intl.NumberFormat(opts?.locale ?? "es-CO", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function formatPercent(
  ratio: number | null | undefined,
  opts?: { digits?: number; locale?: string; nullLabel?: string }
): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio))
    return opts?.nullLabel ?? "NA";
  const digits = clamp(opts?.digits ?? 1, 0, 4);
  return new Intl.NumberFormat(opts?.locale ?? "es-CO", {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(ratio);
}

/* =========================
 * FECHAS (YMD utilidades)
 * =======================*/

/**
 * Convierte Date → 'YYYY-MM-DD' (en la TZ indicada solo para representación).
 * Nota: La lógica de día "lógico" viene del backend; aquí solo formateamos.
 */
export function toYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parsea 'YYYY-MM-DD' (sin validar calendario). */
export function parseYMD(ymd: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  const y = Number(m[1]);
  const mm = Number(m[2]);
  const dd = Number(m[3]);
  if (!Number.isFinite(y) || !Number.isFinite(mm) || !Number.isFinite(dd)) return null;
  return { y, m: mm, d: dd };
}

/** Suma días a un YMD usando fecha UTC para evitar TZ locales. */
export function addDaysYMD(ymd: string, days: number): string {
  const p = parseYMD(ymd);
  if (!p) return ymd;
  const utc = new Date(Date.UTC(p.y, p.m - 1, p.d));
  utc.setUTCDate(utc.getUTCDate() + days);
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, "0")}-${String(
    utc.getUTCDate()
  ).padStart(2, "0")}`;
}

/** Diferencia de días entre dos YMD (fin - inicio). */
export function diffDaysYMD(startYMD: string, endYMD: string): number {
  const a = parseYMD(startYMD);
  const b = parseYMD(endYMD);
  if (!a || !b) return NaN;
  const da = Date.UTC(a.y, a.m - 1, a.d);
  const db = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((db - da) / 86400000);
}

/**
 * Formatea epoch segundos a string local legible.
 * Usa Intl.DateTimeFormat con TZ explícita (por defecto America/Bogota).
 */
export function epochSecToLocalString(
  epochSec: number | null | undefined,
  opts?: Intl.DateTimeFormatOptions & { timeZone?: string; locale?: string }
): string {
  if (!epochSec && epochSec !== 0) return "—";
  const d = new Date(epochSec * 1000);
  const { locale, ...fmt } = opts ?? {};
  const formatter = new Intl.DateTimeFormat(locale ?? "es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: DEFAULT_TZ,
    ...fmt,
  });
  return formatter.format(d);
}

/* =========================
 * DURACIONES
 * =======================*/

/** Convierte segundos a 'xh ym', 'mm:ss' o '0s' según tamaño. */
export function formatDurationSeconds(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

/** Devuelve 'YYYY-MM-DD — YYYY-MM-DD' para mostrar rangos compactos. */
export function formatYmdRange(start: string, end: string): string {
  return `${start} — ${end}`;
}
