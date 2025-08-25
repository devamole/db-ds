// Tipos canónicos del dashboard (evita acoplarse a componentes específicos)

export type Granularity = "daily" | "weekly" | "monthly";
export type Denominator = "completed" | "all";

export type DashboardFilters = {
  
  start: string;               // YYYY-MM-DD
  end: string;                 // YYYY-MM-DD
  granularity: Granularity;
  threshold: number;           // 0..100
  denominator: Denominator;
  userId?: string | null;
};
