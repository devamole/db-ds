import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { execute, type DailyCycleReasonRow } from "@/infra/db/turso";
import { reasonsByDailyQuery } from "@/infra/db/queries//reasons_by_daily.sql";

export const runtime = "nodejs";

type Params = { dailyId: string };
type RouteContext = { params: Promise<Params> }; // ← Next 15: params como Promise

export async function GET(req: NextRequest, ctx: RouteContext) {
  try {
    const { dailyId } = await ctx.params; // ← await al Promise de params
    const id = Number(dailyId);
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: "dailyId inválido" }, { status: 400 });
    }

    const sp = req.nextUrl.searchParams;
    const includeRaw = sp.get("includeRaw") === "1" || sp.get("includeRaw") === "true";

    const rows = await execute<DailyCycleReasonRow>(reasonsByDailyQuery(includeRaw), {
      daily_id: id,
    });

    return NextResponse.json(rows);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Error interno" }, { status: 500 });
  }
}
