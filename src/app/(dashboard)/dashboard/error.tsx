"use client";

// Client Component (error boundary de la ruta /dashboard)
import { useEffect } from "react";
import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // console.error("Dashboard error:", error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-[900px] px-4 py-16 text-center">
      <h1 className="mb-2 text-2xl font-semibold">Algo salió mal</h1>
      <p className="mb-6 text-muted-foreground">
        No pudimos cargar el dashboard. {error?.message ?? ""}
      </p>
      <div className="inline-flex gap-3">
        <button
          onClick={() => reset()}
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:opacity-90"
        >
          Reintentar
        </button>
        <Link
          href="/"
          className="rounded-md border px-4 py-2 hover:bg-accent hover:text-accent-foreground"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
