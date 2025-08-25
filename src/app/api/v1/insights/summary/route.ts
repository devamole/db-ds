import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { execute, type ComplianceRow } from "@/infra/db/turso";
import { complianceQuery } from "@/infra/db/queries/compliance.sql";
import { reasonsTaxonomyQuery } from "@/infra/db/queries/reasons_taxonomy.sql";
import { getLlmAdapter } from "@/infra/llm";
import type { InsightRequest, InsightResponse } from "@/infra/llm/types";

export const runtime = "nodejs";

type Granularity = "daily" | "weekly" | "monthly";
type Denominator = "completed" | "all";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;

    const start = sp.get("start");
    const end = sp.get("end");
    const userId = sp.get("userId");
    const threshold = Number(sp.get("threshold") ?? 70);
    const granularity = (sp.get("granularity") as Granularity) || "daily";
    const denominator = (sp.get("denominator") as Denominator) || "completed";

    if (!start || !end) {
      return NextResponse.json(
        { error: "Parámetros requeridos: start, end (YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    const thr = Number.isFinite(threshold) ? Math.min(100, Math.max(0, threshold)) : 70;

    // 1) Datos agregados
    const [compliance, reasonsTax] = await Promise.all([
      execute<ComplianceRow>(complianceQuery(granularity, denominator), {
        start,
        end,
        user_id: userId ?? null,
        threshold: thr,
      }),
      execute<{ code: string; count: number }>(reasonsTaxonomyQuery(), {
        start,
        end,
        user_id: userId ?? null,
      }),
    ]);

    const reasons = reasonsTax.map((r) => ({ reason: r.code, count: r.count }));

    // 2) Invocar LLM (o adapter none)
    const adapter = getLlmAdapter();
    const reqPayload: InsightRequest = {
      filters: { start, end, granularity, threshold: thr, denominator, userId: userId ?? undefined },
      stats: { compliance, reasons },
      locale: "es-CO",
      tz: "America/Bogota",
    };

    const insight: InsightResponse = await adapter.generateInsights(reqPayload);
    return NextResponse.json(insight);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Error interno" }, { status: 500 });
  }
}
