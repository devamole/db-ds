export default function DashboardLoading() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 py-6 lg:px-6 animate-pulse">
      {/* Filtros */}
      <div className="mb-4">
        <div className="h-10 w-full max-w-4xl rounded-md bg-muted" />
        <div className="mt-3 h-5 w-72 rounded bg-muted" />
      </div>

      {/* KPI cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border p-4">
            <div className="h-4 w-24 rounded bg-muted" />
            <div className="mt-3 h-8 w-32 rounded bg-muted" />
            <div className="mt-4 h-2 w-full rounded bg-muted" />
          </div>
        ))}
      </div>

      {/* Gráficas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border p-4">
          <div className="mb-4 h-5 w-40 rounded bg-muted" />
          <div className="h-56 w-full rounded bg-muted" />
        </div>
        <div className="rounded-xl border p-4">
          <div className="mb-4 h-5 w-40 rounded bg-muted" />
          <div className="h-56 w-full rounded bg-muted" />
        </div>
      </div>

      {/* Tabla */}
      <div className="mt-8 rounded-xl border p-4">
        <div className="mb-4 h-5 w-32 rounded bg-muted" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="my-2 h-10 w-full rounded-md bg-muted"
          />
        ))}
      </div>
    </main>
  );
}
