/**
 * Listado de ciclos (para la tabla del dashboard) con contadores de mensajes.
 *
 * Parámetros:
 *  - :start (YYYY-MM-DD)
 *  - :end   (YYYY-MM-DD)
 *  - :user_id (NULL = todos)
 */
export function daysListQuery(): string {
  return `
    WITH msg AS (
      SELECT
        m.daily_id,
        SUM(CASE WHEN m.type = 'morning'  THEN 1 ELSE 0 END) AS morning_msgs,
        SUM(CASE WHEN m.type = 'update'   THEN 1 ELSE 0 END) AS update_msgs,
        SUM(CASE WHEN m.type = 'followup' THEN 1 ELSE 0 END) AS followup_msgs
      FROM messages m
      GROUP BY m.daily_id
    )
    SELECT
      d.id AS daily_id,
      d.user_id,
      d.date,
      d.state,
      d.score,
      COALESCE(msg.morning_msgs, 0)  AS morning_msgs,
      COALESCE(msg.update_msgs, 0)   AS update_msgs,
      COALESCE(msg.followup_msgs, 0) AS followup_msgs,
      d.first_morning_at,
      d.first_update_at,
      d.morning_prompt_at,
      d.evening_prompt_at,
      d.closed_at,
      d.workload_points,
      d.workload_level
    FROM daily_status d
    LEFT JOIN msg ON msg.daily_id = d.id
    WHERE d.date BETWEEN :start AND :end
      AND (:user_id IS NULL OR d.user_id = :user_id)
    ORDER BY d.date DESC, d.id DESC;
  `;
}
