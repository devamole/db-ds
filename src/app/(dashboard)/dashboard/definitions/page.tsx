export const metadata = {
  title: "Definiciones",
};

export default function DefinitionsPage() {
  return (
    <main className="mx-auto w-full max-w-[900px] px-4 py-8 lg:px-6">
      <h1 className="mb-6 text-2xl font-semibold">Definiciones del dashboard</h1>

      <section className="prose prose-sm dark:prose-invert max-w-none">
        <h2>Completed</h2>
        <p>
          Un ciclo se considera <strong>completed</strong> cuando existe al menos un
          mensaje con <code>type=&quotmorning&quot</code> y al menos uno con <code>type=&quotupdate&quot</code> enlazados
          al mismo <code>daily_id</code>. Es independiente del estado final (<code>state</code>).
        </p>

        <h2>Compliance</h2>
        <p>
          Sobre los ciclos <em>completed</em>, calculamos el porcentaje donde <code>score</code> es
          mayor o igual al <em>threshold</em> (por defecto <code>70</code>). Este umbral es
          configurable desde los filtros del tablero.
        </p>

        <h2>Granularity</h2>
        <ul>
          <li><strong>daily</strong>: agrupación por <code>daily_status.date</code> (YYYY-MM-DD).</li>
          <li><strong>weekly</strong>: <code>strftime(&apos%Y-W%W&apos, date)</code> (semana ISO aproximada).</li>
          <li><strong>monthly</strong>: <code>substr(date,1,7)</code> (YYYY-MM).</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Nota: la semana <code>W00</code> puede aparecer en bordes de año. Para informes rígidos se
          puede normalizar en el backend.
        </p>

        <h2>Reasons (por qué no se cumplieron objetivos)</h2>
        <ul>
          <li><code>missing_morning</code>: no se registró plan en la mañana.</li>
          <li><code>missing_update</code>: no se registró actualización en la tarde/noche.</li>
          <li><code>low_score</code>: el ciclo fue <em>completed</em> pero el <code>score</code> quedó bajo el umbral.</li>
          <li><code>needs_followup</code>: el flujo requirió una pregunta adicional (estado).</li>
          <li><code>other</code>: cualquier otro caso no clasificado arriba.</li>
        </ul>

        <h2>Día lógico y zona horaria</h2>
        <p>
          <code>daily_status.date</code> representa el <em>día lógico</em> según la zona horaria del usuario
          (IANA en <code>users.tz</code>). En el dashboard siempre se indica que <em>date</em> es lógico para evitar
          confusiones al comparar usuarios con TZ diferentes.
        </p>
      </section>
    </main>
  );
}
