/**
 * Carga (workload) y cumplimiento sobre todos los ciclos.
 *
 * Parámetros:
 *  - :start, :end     (YYYY-MM-DD)
 *  - :user_id         (NULL = todos)
 *  - :threshold       (0..100)
 */

export type Granularity = "daily" | "weekly" | "monthly";

function groupKeyExpr(g: Granularity): string {
  switch (g) {
    case "weekly":
      return "strftime('%Y-W%W', date)";
    case "monthly":
      return "substr(date,1,7)";
    case "daily":
    default:
      return "date";
  }
}

export function workloadQuery(granularity: Granularity): string {
  const g = groupKeyExpr(granularity);
  return `
    WITH agg AS (
      SELECT
        d.id AS daily_id,
        d.date,
        d.workload_points,
        d.workload_level,
        d.score,
        SUM(CASE WHEN m.type='morning' THEN 1 ELSE 0 END) AS morning_cnt,
        SUM(CASE WHEN m.type='update'  THEN 1 ELSE 0 END) AS update_cnt
      FROM daily_status d
      LEFT JOIN messages m ON m.daily_id = d.id
      WHERE d.date BETWEEN :start AND :end
        AND (:user_id IS NULL OR d.user_id = :user_id)
      GROUP BY d.id
    ),
    labelled AS (
      SELECT
        *,
        CASE WHEN morning_cnt > 0 AND update_cnt > 0 THEN 1 ELSE 0 END AS completed,
        CASE WHEN score IS NOT NULL AND score >= :threshold THEN 1 ELSE 0 END AS met
      FROM agg
    )
    SELECT
      ${g} AS groupKey,
      COUNT(*) AS cycles,
      CAST(AVG(workload_points) AS REAL) AS avg_points,
      SUM(CASE WHEN workload_level='high' THEN 1 ELSE 0 END) AS high_load,
      SUM(completed) AS completed,
      SUM(met) AS met,
      CAST(SUM(met) * 1.0 / NULLIF(COUNT(*), 0) AS REAL) AS compliance_over_all
    FROM labelled
    GROUP BY 1
    ORDER BY 1 ASC;
  `;
}
