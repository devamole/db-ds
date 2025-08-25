"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Tipos canónicos del dashboard
 */
export type Granularity = "daily" | "weekly" | "monthly";
export type Denominator = "completed" | "all";
type Patch = Partial<Record<keyof DashboardFilters, string | number | null | undefined>>;

export type DashboardFilters = {
  start: string;               // YYYY-MM-DD
  end: string;                 // YYYY-MM-DD
  granularity: Granularity;
  threshold: number;           // 0..100
  denominator: Denominator;
  userId?: string | null;
};

/** Paso 1: utilidades de fecha y clamps */
function formatYMD(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function addDays(d: Date, delta: number): Date {
  const nd = new Date(d);
  nd.setDate(nd.getDate() + delta);
  return nd;
}
function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Paso 2: defaults (últimos 14 días, granularidad diaria, threshold 70, denominator completed) */
function getDefaultFilters(): DashboardFilters {
  const today = new Date();
  const start = formatYMD(addDays(today, -13));
  const end = formatYMD(today);
  return {
    start,
    end,
    granularity: "daily",
    threshold: 70,
    denominator: "completed",
  };
}

/** Paso 3: parsear SearchParams → DashboardFilters con saneamiento */
function parseFromSearch(sp: URLSearchParams | null): DashboardFilters {
  const d = getDefaultFilters();
  if (!sp) return d;

  const start = sp.get("start") || d.start;
  const end = sp.get("end") || d.end;

  const g = sp.get("granularity");
  const granularity: Granularity =
    g === "weekly" ? "weekly" : g === "monthly" ? "monthly" : "daily";

  const th = Number(sp.get("threshold") ?? d.threshold);
  const threshold = Number.isFinite(th) ? clamp(th, 0, 100) : d.threshold;

  const denom = sp.get("denominator");
  const denominator: Denominator = denom === "all" ? "all" : "completed";

  const userId = sp.get("userId") || undefined;

  return { start, end, granularity, threshold, denominator, userId };
}

/** Paso 4: hook principal: lectura + helpers para mutar URL (replace por defecto, sin scroll) */
export function useDashboardFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => parseFromSearch(searchParams), [searchParams]);

  const buildNextSearch = useCallback(
    (patch: Record<string, string | number | null | undefined>) => {
      const sp = new URLSearchParams(searchParams?.toString() ?? "");
      Object.entries(patch).forEach(([k, v]) => {
        if (v === null || v === undefined || v === "") sp.delete(k);
        else sp.set(k, String(v));
      });
      return sp;
    },
    [searchParams]
  );

  const replace = useCallback(
    (patch: Record<string, string | number | null | undefined>) => {
      const sp = buildNextSearch(patch);
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    },
    [buildNextSearch, pathname, router]
  );

  // Helpers semánticos
  const setRange = useCallback(
    (start: string, end: string) => replace({ start, end }),
    [replace]
  );

  const setGranularity = useCallback(
    (granularity: Granularity) => replace({ granularity }),
    [replace]
  );

  const setThreshold = useCallback(
    (threshold: number) => replace({ threshold: clamp(Number(threshold) || 0, 0, 100) }),
    [replace]
  );

  const setDenominator = useCallback(
    (denominator: Denominator) => replace({ denominator }),
    [replace]
  );

  const setUserId = useCallback(
    (userId?: string | null) => replace({ userId: userId ?? null }),
    [replace]
  );

  const clear = useCallback(() => {
    const d = getDefaultFilters();
    replace({
      start: d.start,
      end: d.end,
      granularity: d.granularity,
      threshold: d.threshold,
      denominator: d.denominator,
      userId: null,
    });
  }, [replace]);

  return {
    filters,
    // setters de alto nivel
    setRange,
    setGranularity,
    setThreshold,
    setDenominator,
    setUserId,
    clear,
    // utilidades
    patch: replace, // alias semántico
    toQueryString: () => {
      const sp = new URLSearchParams();
      sp.set("start", filters.start);
      sp.set("end", filters.end);
      sp.set("granularity", filters.granularity);
      sp.set("threshold", String(filters.threshold));
      sp.set("denominator", filters.denominator);
      if (filters.userId) sp.set("userId", filters.userId);
      return sp.toString();
    },
  };
}

export default useDashboardFilters;
