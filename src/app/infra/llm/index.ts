import "server-only";
import type { LlmAdapter } from "./types";
import { GeminiAdapter } from "./gemini";

/**
 * Factory de proveedor LLM según variables de entorno.
 * - LLM_PROVIDER: "gemini" (default) | "none" (desactiva IA)
 * - GEMINI_API_KEY: API key para @google/generative-ai
 * - LLM_MODEL: nombre del modelo (p. ej., "gemini-1.5-flash" | "gemini-1.5-pro")
 */

function env(name: string): string | undefined {
  return process.env[name] ?? process.env[`NEXT_PUBLIC_${name}`];
}

export function getLlmAdapter(): LlmAdapter {
  const provider = (env("LLM_PROVIDER") || "gemini").toLowerCase();

  if (provider === "none") {
    // Adapter nulo (útil en dev o si no quieres costos de LLM)
    return {
      async generateInsights(req) {
        const total = req.stats.reasons.reduce((s, r) => s + (r.count || 0), 0);
        const sorted = [...req.stats.reasons].sort((a, b) => b.count - a.count);
        const top = sorted.slice(0, 3).map((r) => ({
          code: r.reason,
          share: total > 0 ? r.count / total : 0,
        }));

        return {
          summary: "Insights desactivados (LLM_PROVIDER=none). Se muestran datos deterministas.",
          bullets: [
            `Rango: ${req.filters.start} a ${req.filters.end}; granularidad ${req.filters.granularity}.`,
            `Umbral: ${req.filters.threshold}; denominador: ${req.filters.denominator}.`,
          ],
          topReasons: top,
          recommendations: ["Activa un proveedor LLM (p. ej., Gemini) para recibir recomendaciones generadas."],
          meta: { provider: "none", model: "none", generatedAt: new Date().toISOString() },
        };
      },
    };
  }

  // Gemini (default)
  return new GeminiAdapter({
    apiKey: env("GEMINI_API_KEY") || "",
    model: env("LLM_MODEL") || "gemini-1.5-flash",
  });
}
