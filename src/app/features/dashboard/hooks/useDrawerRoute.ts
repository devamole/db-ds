"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Hook para manejar la ruta de drawer (intercepted) de ciclo:
 *   base:   /dashboard
 *   drawer: /dashboard/cycle/[dailyId]
 *
 * Preserva los search params al abrir/cerrar y evita scroll.
 */
export function useDrawerRoute(opts?: { baseSegment?: string }) {
  const baseSegment = opts?.baseSegment ?? "dashboard";

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Paso 1: derivar basePath y estado actual del drawer a partir del pathname
  const { basePath, isOpen, dailyId } = useMemo(() => {
    const segments = (pathname || "/").split("/").filter(Boolean);
    const idx = segments.indexOf(baseSegment);
    const base = idx >= 0 ? `/${segments.slice(0, idx + 1).join("/")}` : "/dashboard";

    let open = false;
    let id: number | null = null;

    if (idx >= 0 && segments[idx + 1] === "cycle" && segments[idx + 2]) {
      const parsed = Number(segments[idx + 2]);
      if (Number.isFinite(parsed)) {
        open = true;
        id = parsed;
      }
    }
    return { basePath: base, isOpen: open, dailyId: id };
  }, [pathname, baseSegment]);

  // Paso 2: conservar los search params para no perder filtros
  const preserveQuery = useMemo(() => {
    const sp = new URLSearchParams(searchParams?.toString() ?? "");
    return sp.toString() ? `?${sp.toString()}` : "";
  }, [searchParams]);

  // Paso 3: helpers para abrir/cerrar y construir hrefs
  const hrefFor = (id: number | string) => `${basePath}/cycle/${id}${preserveQuery}`;
  const open = (id: number | string) =>
    router.replace(hrefFor(id), { scroll: false });
  const close = () => router.replace(`${basePath}${preserveQuery}`, { scroll: false });

  return {
    basePath,          // e.g., "/dashboard"
    isOpen,            // ¿está el drawer abierto?
    dailyId,           // número o null
    open,              // open(123)
    close,             // close()
    hrefFor,           // hrefFor(123)
    preserveQuery,     // "?start=...&end=..."
  };
}

export default useDrawerRoute;
