/**
 * Tiempos derivados por periodo:
 *  - TTP: first_morning_at - morning_prompt_at
 *  - TTU: first_update_at - evening_prompt_at
 *  - LTD: closed_at - morning_prompt_at
 *
 * Parámetros:
 *  - :start, :end  (YYYY-MM-DD)
 *  - :user_id      (NULL = todos)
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

export function timeQuery(granularity: Granularity): string {
  const g = groupKeyExpr(granularity);
  return `
    WITH base AS (
      SELECT
        d.date,
        d.morning_prompt_at,
        d.evening_prompt_at,
        d.first_morning_at,
        d.first_update_at,
        d.closed_at
      FROM daily_status d
      WHERE d.date BETWEEN :start AND :end
        AND (:user_id IS NULL OR d.user_id = :user_id)
    ),
    tt AS (
      SELECT
        date,
        CASE
          WHEN first_morning_at IS NOT NULL AND morning_prompt_at IS NOT NULL
          THEN max(0, first_morning_at - morning_prompt_at)
        END AS ttp,
        CASE
          WHEN first_update_at IS NOT NULL AND evening_prompt_at IS NOT NULL
          THEN max(0, first_update_at - evening_prompt_at)
        END AS ttu,
        CASE
          WHEN closed_at IS NOT NULL AND morning_prompt_at IS NOT NULL
          THEN max(0, closed_at - morning_prompt_at)
        END AS ltd
      FROM base
    )
    SELECT
      ${g} AS groupKey,
      COUNT(ttp)                AS n_ttp,
      CAST(AVG(ttp) AS REAL)    AS avg_ttp,
      MIN(ttp)                  AS min_ttp,
      MAX(ttp)                  AS max_ttp,
      COUNT(ttu)                AS n_ttu,
      CAST(AVG(ttu) AS REAL)    AS avg_ttu,
      MIN(ttu)                  AS min_ttu,
      MAX(ttu)                  AS max_ttu,
      COUNT(ltd)                AS n_ltd,
      CAST(AVG(ltd) AS REAL)    AS avg_ltd,
      MIN(ltd)                  AS min_ltd,
      MAX(ltd)                  AS max_ltd
    FROM tt
    GROUP BY 1
    ORDER BY 1 ASC;
  `;
}
