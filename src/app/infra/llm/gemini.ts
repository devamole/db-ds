import "server-only";
import crypto from "node:crypto";
import { GoogleGenerativeAI, SchemaType, type Schema } from "@google/generative-ai";
import type { InsightRequest, InsightResponse, LlmAdapter } from "./types";

/**
 * Adapter Gemini 1.5 (Google AI):
 * - SDK: @google/generative-ai
 * - Salida: JSON tipado con responseSchema + responseMimeType
 */

type GeminiAdapterOptions = {
  apiKey: string;
  model?: string; // "gemini-1.5-flash" (rápido y barato) o "gemini-1.5-pro" (más preciso)
  temperature?: number;
  topK?: number;
  topP?: number;
  maxOutputTokens?: number;
  systemInstruction?: string;
};

// Schema de salida (JSON) para forzar el shape de InsightResponse
const INSIGHT_SCHEMA: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    summary: { type: SchemaType.STRING },
    bullets: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
    },
    topReasons: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          code: { type: SchemaType.STRING },
          share: { type: SchemaType.NUMBER }, // 0..1
        },
        required: ["code", "share"],
      },
    },
    recommendations: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
    },
    meta: {
      type: SchemaType.OBJECT,
      properties: {
        provider: { type: SchemaType.STRING },
        model: { type: SchemaType.STRING },
        generatedAt: { type: SchemaType.STRING },
        inputHash: { type: SchemaType.STRING },
      },
    },
  },
  required: ["summary", "bullets", "topReasons", "recommendations"],
};

export class GeminiAdapter implements LlmAdapter {
  private client: GoogleGenerativeAI;
  private modelName: string;
  private genCfg: {
    temperature: number;
    topK?: number;
    topP?: number;
    maxOutputTokens: number;
    responseMimeType: "application/json";
    responseSchema: Schema;
  };
  private system: string;

  constructor(opts: GeminiAdapterOptions) {
    if (!opts.apiKey) {
      throw new Error(
        "[LLM:Gemini] Falta GEMINI_API_KEY. Configura la API key en .env.local o el entorno de despliegue."
      );
    }
    this.client = new GoogleGenerativeAI(opts.apiKey);

    this.modelName = opts.model || "gemini-1.5-flash";
    this.system =
      opts.systemInstruction ??
      [
        "Eres un analista de producto para un dashboard de dailys.",
        "Devuelve SIEMPRE JSON válido y conciso con hallazgos accionables.",
        "Específico, cuantitativo, directo. Evita tecnicismos innecesarios.",
        "No inventes métricas; limita tus conclusiones a los datos entregados.",
        "Idioma de salida: español neutro (es-ES/es-CO).",
      ].join(" ");

    // Configuración de generación por defecto
    this.genCfg = {
      temperature: opts.temperature ?? 0.2,
      topK: opts.topK ?? 40,
      topP: opts.topP ?? 0.95,
      maxOutputTokens: opts.maxOutputTokens ?? 512,
      responseMimeType: "application/json",
      responseSchema: INSIGHT_SCHEMA,
    };
  }

  /** Hash estable del input para trazabilidad y deduplicación de caches. */
  private hashInput(obj: unknown): string {
    const h = crypto.createHash("sha256");
    h.update(JSON.stringify(obj));
    return h.digest("hex").slice(0, 16);
  }

  /**
   * Llama a Gemini con salida JSON tipada,
   * usando generación de respuesta estructurada (responseSchema).
   */
  async generateInsights(req: InsightRequest): Promise<InsightResponse> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: this.system,
    });

    const inputHash = this.hashInput(req);
    const locale = req.locale || "es-CO";

    // Prompt compacto y explícito (instrucciones + datos estrictamente estructurados)
    const userPrompt = [
      `Genera insights accionables sobre ciclos de dailys.`,
      `Responde en ${locale}.`,
      `Mantén 1–3 frases en "summary" y 2–5 ítems en "bullets".`,
      `En "topReasons", calcula share = count/total (0..1, 3 decimales máx.).`,
      `En "recommendations", sugiere acciones específicas (no genéricas).`,
      `NO inventes campos; si no hay datos suficientes, dilo de forma explícita.`,
      `Contexto a continuación en JSON.`,
    ].join(" ");

    const payload = { filters: req.filters, stats: req.stats };

    // Timeout "duro" (25s)
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25_000);

    try {
      const result = await model.generateContent(
        {
          contents: [
            { role: "user", parts: [{ text: userPrompt }, { text: JSON.stringify(payload) }] },
          ],
          generationConfig: this.genCfg,
        },
        { signal: ctrl.signal }
      );

      const text = result.response.text(); // JSON por responseMimeType
      let parsed: InsightResponse;

      try {
        parsed = JSON.parse(text) as InsightResponse;
      } catch {
        const candidate = (result.response as any)?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
        parsed = JSON.parse(candidate) as InsightResponse;
      }

      // Normalización mínima
      if (!Array.isArray(parsed.bullets)) parsed.bullets = [];
      if (!Array.isArray(parsed.topReasons)) parsed.topReasons = [];
      if (!Array.isArray(parsed.recommendations)) parsed.recommendations = [];

      parsed.meta = {
        provider: "gemini",
        model: this.modelName,
        generatedAt: new Date().toISOString(),
        inputHash,
        ...(parsed.meta || {}),
      };

      return parsed;
    } catch (err: any) {
      const message =
        err?.name === "AbortError"
          ? "Timeout al invocar Gemini."
          : err?.message || "Error desconocido llamando al LLM.";
      throw new Error(`[LLM:Gemini] ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}
