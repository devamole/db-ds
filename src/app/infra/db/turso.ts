import "server-only";
import { createClient, type Client, type ResultSet } from "@libsql/client";

export type SqlScalar = string | number | null | Uint8Array | bigint | boolean;
type SqlArgs = Record<string, SqlScalar>;

declare global {
  var __turso__: Client | undefined;
}

/** Devuelve el primer valor no vacío entre varias variables de entorno. */
function firstEnv(names: string[]): string | undefined {
  for (const name of names) {
    const v = process.env[name];
    if (typeof v === "string" && v.trim() !== "") return v.trim();
  }
  return undefined;
}

/** Resuelve URL/Token admitiendo alias y valida que no estén indefinidos. */
function resolveDbConfig(): { url: string; authToken?: string } {
  // Alias admitidos (mantiene compatibilidad con tu código actual):
  // Preferidos: TURSO_URL / TURSO_TOKEN
  // Alternativas: TURSO_DATABASE_URL / TURSO_AUTH_TOKEN / LIBSQL_URL / LIBSQL_AUTH_TOKEN
  const url =
    firstEnv(["TURSO_URL", "TURSO_DATABASE_URL", "LIBSQL_URL"]) ?? "";

  // Evita casos típicos de mala configuración: '', 'undefined', 'null'
  if (!url || url === "undefined" || url === "null") {
    throw new Error(
      "[turso] DB_URL_UNSET: define una URL válida en TURSO_URL " +
        "(o TURSO_DATABASE_URL / LIBSQL_URL). Revisa tu .env y la configuración en deploy."
    );
  }

  // El token puede ser opcional (p.ej. libsql local); si es Turso remoto suele ser requerido.
  const authToken = firstEnv(["TURSO_TOKEN", "TURSO_AUTH_TOKEN", "LIBSQL_AUTH_TOKEN"]);

  return { url, authToken };
}

function getClient(): Client {
  if (globalThis.__turso__) return globalThis.__turso__;
  const { url, authToken } = resolveDbConfig();
  const client = createClient({ url, authToken });
  globalThis.__turso__ = client;
  return client;
}

/** Ejecuta SQL parametrizado (named params) y devuelve filas tipadas. */
export async function execute<T = Record<string, unknown>>(
  sql: string,
  args?: SqlArgs
): Promise<T[]> {
  const db = getClient();
  const res: ResultSet = await db.execute({ sql, args: args ?? {} });
  return res.rows as unknown as T[];
}

/** Transacción simple (útil si haces múltiples INSERT/UPDATE). */
export async function runInTransaction<T>(
  fn: (tx: { execute: (sql: string, args?: SqlArgs) => Promise<ResultSet> }) => Promise<T>
): Promise<T> {
  const db = getClient();
  const tx = await db.transaction();
  try {
    const result = await fn({
      execute: (sql: string, args?: SqlArgs) => tx.execute({ sql, args: args ?? {} }),
    });
    await tx.commit();
    return result;
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

/** Ping simple de salud. */
export async function ping(): Promise<boolean> {
  try {
    await execute("SELECT 1 AS ok;");
    return true;
  } catch {
    return false;
  }
}

/* =========================
 * Tipos de filas reutilizables
 * =======================*/

export type ComplianceRow = {
  groupKey: string;
  complianceRate: number | null; // 0..1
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
  reason: string;
  count: number;
};

export type TimeRow = {
  groupKey: string;
  n_ttp: number;
  avg_ttp: number | null;
  min_ttp: number | null;
  max_ttp: number | null;
  n_ttu: number;
  avg_ttu: number | null;
  min_ttu: number | null;
  max_ttu: number | null;
  n_ltd: number;
  avg_ltd: number | null;
  min_ltd: number | null;
  max_ltd: number | null;
};

export type DayListRow = {
  daily_id: number;
  user_id: string;
  date: string;
  state: "pending_morning" | "pending_update" | "needs_followup" | "done" | "expired";
  score: number | null;
  morning_msgs: number;
  update_msgs: number;
  followup_msgs: number;
  first_morning_at: number | null;
  first_update_at: number | null;
  morning_prompt_at: number | null;
  evening_prompt_at: number | null;
  closed_at: number | null;
  workload_points: number | null;
  workload_level: "low" | "normal" | "high" | null;
};

export type WorkloadRow = {
  groupKey: string;
  cycles: number;
  avg_points: number | null;
  high_load: number;
  completed: number;
  met: number;
  compliance_over_all: number | null; // 0..1
};

export type ReasonTaxonomyRow = {
  code: string;
  count: number;
  avg_conf: number | null; // 0..1
};

// Nuevos: tareas por ciclo
export type DailyTaskRow = {
  id: number;
  pos: number;
  text: string;
  est_complexity: "XS" | "S" | "M" | "L" | "XL";
  est_points: number;
  source: "heuristic" | "llm";
  created_at: number; // epoch sec
};

export type DailyCycleReasonRow = {
  code: string;
  confidence: number; // 0..1
  source: "heuristic" | "llm" | "manual";
  message_id: number | null;
  model_version: string | null;
  created_at: number; // epoch sec
  raw?: string | null;
};
