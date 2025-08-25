import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { execute, type DailyTaskRow } from "@/infra/db/turso";
import { tasksByDailyQuery } from "@/infra/db/queries/tasks_by_daily.sql";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ dailyId: string }> };

export async function GET(_req: NextRequest, {params}: RouteContext) {
  try {
    const {dailyId: id} = await params;
    const dailyId = Number(id);
    if (!Number.isFinite(dailyId) || dailyId <= 0) {
      return NextResponse.json({ error: "dailyId inválido" }, { status: 400 });
    }

    const rows = await execute<DailyTaskRow>(tasksByDailyQuery(), { daily_id: dailyId });
    return NextResponse.json(rows);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Error interno" }, { status: 500 });
  }
}
