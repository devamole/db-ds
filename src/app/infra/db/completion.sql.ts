/**
 * Query de completed vs not completed por periodo
 *
 * Parámetros:
 *  - :start (YYYY-MM-DD)
 *  - :end   (YYYY-MM-DD)
 *  - :user_id (nullable)
 */

export type Granularity = "daily" | "weekly" | "monthly";

function groupKeyExpr(granularity: Granularity): string {
  switch (granularity) {
    case "daily":
      return "date";
    case "weekly":
      return "strftime('%Y-W%W', date)";
    case "monthly":
      return "substr(date,1,7)";
  }
}

export function completionQuery(granularity: Granularity): string {
  const g = groupKeyExpr(granularity);

  return `
    WITH agg AS (
      SELECT
        d.id AS daily_id,
        d.user_id,
        d.date,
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
        CASE WHEN morning_cnt > 0 AND update_cnt > 0 THEN 1 ELSE 0 END AS completed
      FROM agg
    )
    SELECT
      ${g} AS groupKey,
      SUM(CASE WHEN completed=1 THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN completed=0 THEN 1 ELSE 0 END) AS notCompleted
    FROM labelled
    GROUP BY 1
    ORDER BY 1 ASC;
  `;
}
