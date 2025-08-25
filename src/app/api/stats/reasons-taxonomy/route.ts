import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { execute, type ReasonTaxonomyRow } from "@/infra/db/turso";
import { reasonsTaxonomyQuery } from "@/infra/db/queries/reasons_taxonomy.sql";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const start = sp.get("start");
    const end = sp.get("end");
    const userId = sp.get("userId");

    if (!start || !end) {
      return NextResponse.json(
        { error: "Parámetros requeridos: start, end (YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    const rows = await execute<ReasonTaxonomyRow>(reasonsTaxonomyQuery(), {
      start,
      end,
      user_id: userId ?? null,
    });

    return NextResponse.json(rows);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Error interno" }, { status: 500 });
  }
}
