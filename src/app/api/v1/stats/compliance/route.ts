export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { execute, type ComplianceRow } from "@/infra/db/turso";
import { z } from "zod";

const schema = z.object({
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  granularity: z.enum(["daily", "weekly", "monthly"]),
  userId: z.string().optional().nullable(),
  threshold: z.coerce.number().min(0).max(100).default(70),
  denominator: z.enum(["completed", "all"]).default("completed"),
});

function groupKeyExpr(granularity: "daily" | "weekly" | "monthly") {
  switch (granularity) {
    case "daily":
      return "date";
    case "weekly":
      return "strftime('%Y-W%W', date)";
    case "monthly":
      return "substr(date,1,7)";
  }
}

export async function GET(req: NextRequest) {
  const parsed = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const params = parsed.data;

  try {
    const groupExpr = groupKeyExpr(params.granularity);

    const baseCte = `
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

    const selectCompletedDenom = `
      ${baseCte}
      SELECT
        ${groupExpr} AS groupKey,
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

    const selectAllDenom = `
      ${baseCte}
      SELECT
        ${groupExpr} AS groupKey,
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

    const sql =
      params.denominator === "completed" ? selectCompletedDenom : selectAllDenom;

    const rows = await execute<ComplianceRow>(sql, {
      start: params.start,
      end: params.end,
      user_id: params.userId ?? null,
      threshold: params.threshold,
    });

    return NextResponse.json(rows);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Internal Server Error" },
      { status: 500 }
    );
  }
}
