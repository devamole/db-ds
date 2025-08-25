/**
 * Lista de tareas (ordenadas) para un ciclo diario.
 *
 * Parámetros:
 *  - :daily_id
 */

export function tasksByDailyQuery(): string {
  return `
    SELECT
      t.id, t.pos, t.text, t.est_complexity, t.est_points, t.source, t.created_at
    FROM daily_tasks t
    WHERE t.daily_id = :daily_id
    ORDER BY t.pos ASC;
  `;
}
