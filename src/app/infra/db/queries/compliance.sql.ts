/**
 * Query de cumplimiento (compliance)
 * Acepta granularidad (daily|weekly|monthly) y denominador (completed|all).
 *
 * Parámetros (named):
 *  - :start (YYYY-MM-DD)
 *  - :end   (YYYY-MM-DD)
 *  - :user_id (nullable)
 *  - :threshold (0..100)
 */

export type Granularity = "daily" | "weekly" | "monthly";
export type Denominator = "completed" | "all";

function groupKeyExpr(granularity: Granularity): string {
  switch (granularity) {
    case "daily":
      return "date";
    case "weekly":
      // Semana ISO aproximada; considera normalización futura si te afecta W00
      return "strftime('%Y-W%W', date)";
    case "monthly":
      return "substr(date,1,7)";
  }
}

const BASE_CTE = `
  WITH agg AS (
    SELECT
      d.id            AS daily_id,
      d.user_id,
      d.date,
      d.state,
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
      CASE WHEN score IS NOT NULL AND score >= :threshold THEN 1 ELSE 0 END AS met_expectations
    FROM agg
  )
`;

/**
 * Devuelve el SQL completo para compliance según el denominador.
 */
export function complianceQuery(granularity: Granularity, denominator: Denominator): string {
  const g = groupKeyExpr(granularity);

  if (denominator === "completed") {
    return `
      ${BASE_CTE}
      SELECT
        ${g} AS groupKey,
        SUM(CASE WHEN completed=1 AND met_expectations=1 THEN 1 ELSE 0 END) AS met,
        SUM(CASE WHEN completed=1 THEN 1 ELSE 0 END) AS denom,
        SUM(completed) AS completedCycles,
        CAST(
          SUM(CASE WHEN completed=1 AND met_expectations=1 THEN 1 ELSE 0 END) * 1.0
          / NULLIF(SUM(CASE WHEN completed=1 THEN 1 ELSE 0 END), 0)
        AS REAL) AS complianceRate
      FROM labelled
      GROUP BY 1
      ORDER BY 1 ASC;
    `;
  }

  // denominator === "all"
  return `
    ${BASE_CTE}
    SELECT
      ${g} AS groupKey,
      SUM(met_expectations) AS met,
      COUNT(*) AS denom,
      SUM(completed) AS completedCycles,
      CAST(
        SUM(met_expectations) * 1.0 / NULLIF(COUNT(*), 0)
      AS REAL) AS complianceRate
    FROM labelled
    GROUP BY 1
    ORDER BY 1 ASC;
  `;
}
