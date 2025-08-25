import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { execute, type TimeRow } from "@/infra/db/turso";
import { timeQuery } from "@/infra/db/queries/time.sql";

export const runtime = "nodejs";

type Granularity = "daily" | "weekly" | "monthly";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const start = sp.get("start");
    const end = sp.get("end");
    const userId = sp.get("userId");
    const gran = (sp.get("granularity") as Granularity) || "daily";

    if (!start || !end) {
      return NextResponse.json(
        { error: "Parámetros requeridos: start, end (YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    const rows = await execute<TimeRow>(timeQuery(gran), {
      start,
      end,
      user_id: userId ?? null,
    });

    return NextResponse.json(rows);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Error interno" }, { status: 500 });
  }
}
