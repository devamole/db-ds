// src/app/api/v1/stats/reasons/route.ts
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { execute, type ReasonRow } from "@/infra/db/turso";
import { z } from "zod";

const schema = z.object({
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  userId: z.string().optional().nullable(),
  threshold: z.coerce.number().min(0).max(100).default(70),
});

export async function GET(req: NextRequest) {
  // Validación de query params (400 si son inválidos)
  const parsed = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const params = parsed.data;

  try {
    const sql = `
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

    const rows = await execute<ReasonRow>(sql, {
      start: params.start,
      end: params.end,
      user_id: params.userId ?? null,
      threshold: params.threshold,
    });

    return NextResponse.json(rows);
  } catch (err: any) {
    // 500 si falla la DB u otro error interno
    return NextResponse.json(
      { error: err?.message ?? "Internal Server Error" },
      { status: 500 }
    );
  }
}
