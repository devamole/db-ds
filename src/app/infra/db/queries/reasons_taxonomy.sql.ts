/**
 * Ranking de razones (taxonomía multi-etiqueta) con confianza promedio.
 *
 * Parámetros:
 *  - :start, :end   (YYYY-MM-DD)
 *  - :user_id       (NULL = todos)
 */

export function reasonsTaxonomyQuery(): string {
  return `
    SELECT
      r.code,
      COUNT(*) AS count,
      CAST(AVG(r.confidence) AS REAL) AS avg_conf
    FROM daily_reasons r
    JOIN daily_status d ON d.id = r.daily_id
    WHERE d.date BETWEEN :start AND :end
      AND (:user_id IS NULL OR d.user_id = :user_id)
    GROUP BY r.code
    ORDER BY count DESC, avg_conf DESC;
  `;
}
