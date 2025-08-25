import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { execute, type WorkloadRow } from "@/infra/db/turso";
import { workloadQuery } from "@/infra/db/queries/workload.sql";

export const runtime = "nodejs";

type Granularity = "daily" | "weekly" | "monthly";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const start = sp.get("start");
    const end = sp.get("end");
    const userId = sp.get("userId");
    const threshold = Number(sp.get("threshold") ?? 70);
    const gran = (sp.get("granularity") as Granularity) || "daily";

    if (!start || !end) {
      return NextResponse.json(
        { error: "Parámetros requeridos: start, end (YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    const thr = Number.isFinite(threshold) ? Math.min(100, Math.max(0, threshold)) : 70;

    const rows = await execute<WorkloadRow>(workloadQuery(gran), {
      start,
      end,
      user_id: userId ?? null,
      threshold: thr,
    });

    return NextResponse.json(rows);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Error interno" }, { status: 500 });
  }
}
