"use client";

import { useMemo } from "react";

import TopFilter from "@/features/dashboard/components/TopFilters";
import KpiGrid from "@/features/dashboard/components/KpiGrid";
import ComplianceTrendCard from "@/features/dashboard/components/ComplianceTrendCard";
import CompletionStackedCard from "@/features/dashboard/components/CompletionStackedCard";
import ReasonsRankingCard from "@/features/dashboard/components/ReasonsRankingCard";
import InsightsPanel from "@/features/dashboard/components/InsightsPanel";
import LeadTimeCard from "@/features/dashboard/components/LeadTimeCard";
import WorkloadTrendCard from "@/features/dashboard/components/WorkloadTrendCard";
import CyclesTable from "@/features/dashboard/components/CyclesTable";
import CycleDrawer from "@/features/dashboard/components/CycleDrawer";

import { useDashboardFilters } from "@/features/dashboard/hooks/useDashboardFilters";
import { useDrawerRoute } from "@/features/dashboard/hooks/useDrawerRoute";

export default function DashboardPage() {
  const { filters } = useDashboardFilters();
  const { isOpen, dailyId, close } = useDrawerRoute();

  const header = useMemo(
    () => ({
      title: "Dashboard",
      subtitle: "Seguimiento, causas y tiempos del ciclo diario",
    }),
    []
  );

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      {/* Header */}
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {header.title}
          </h1>
          <p className="text-sm text-muted-foreground">{header.subtitle}</p>
        </div>
      </div>

      {/* Filtros superiores */}
      <div className="mb-6">
        <TopFilter />
      </div>

      {/* KPIs */}
      <div className="mb-6">
        <KpiGrid filters={filters} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Columna de gráficas (2/3) */}
        <div className="space-y-6 lg:col-span-2">
          <ComplianceTrendCard filters={filters} />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <CompletionStackedCard filters={filters} />
            <ReasonsRankingCard filters={filters} />
          </div>

          {/* Nuevas cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <LeadTimeCard filters={filters} />
            <WorkloadTrendCard filters={filters} />
          </div>
        </div>

        {/* Columna lateral (1/3) */}
        <div className="space-y-6">
          <InsightsPanel filters={filters} />
          <CyclesTable filters={filters} />
        </div>
      </div>

      {/* Drawer de detalle */}
      <CycleDrawer dailyId={dailyId ?? 0} open={isOpen} onClose={close} />
    </div>
  );
}
