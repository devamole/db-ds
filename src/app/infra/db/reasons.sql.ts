/**
 * Ranking de razones de no cumplimiento en el rango.
 *
 * Parámetros:
 *  - :start (YYYY-MM-DD)
 *  - :end   (YYYY-MM-DD)
 *  - :user_id (nullable)
 *  - :threshold (0..100)
 */

export function reasonsQuery(): string {
  return `
    WITH agg AS (
      SELECT
        d.id AS daily_id,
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
        CASE WHEN morning_cnt > 0 AND update_cnt > 0 THEN 1 ELSE 0 END AS completed
      FROM agg
    ),
    reasons AS (
      SELECT
        daily_id,
        CASE
          WHEN morning_cnt = 0 THEN 'missing_morning'
          WHEN update_cnt  = 0 THEN 'missing_update'
          WHEN completed = 1 AND score IS NOT NULL AND score < :threshold THEN 'low_score'
          WHEN state = 'needs_followup' THEN 'needs_followup'
          ELSE 'other'
        END AS reason
      FROM labelled
    )
    SELECT reason, COUNT(*) AS count
    FROM reasons
    GROUP BY reason
    ORDER BY count DESC;
  `;
}
