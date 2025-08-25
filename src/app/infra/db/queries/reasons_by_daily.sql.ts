/**
 * Razones (taxonomía) asignadas a un ciclo `daily_id`.
 * Usa `includeRaw=true` para incluir la columna `raw` (evidencia breve).
 *
 * Parámetros (named):
 *  - :daily_id   (INTEGER)
 */
export function reasonsByDailyQuery(includeRaw = false): string {
  return `
    SELECT
      r.code,
      r.confidence,
      r.source,
      r.message_id,
      r.model_version,
      r.created_at
      ${includeRaw ? ", r.raw" : ""}
    FROM daily_reasons r
    WHERE r.daily_id = :daily_id
    ORDER BY r.confidence DESC, r.code ASC;
  `;
}
