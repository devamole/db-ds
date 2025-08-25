// src/lib/querystring.ts
//
// Utilidades pequeñas para serializar y parsear parámetros de query (URLSearchParams)
// de forma segura y tipada. Diseñado para trabajar bien con Next.js (App Router)
// y con objetos de filtros (string | number | boolean | null | undefined).

export type QSPrimitive = string | number | boolean | null | undefined;
export type QSInput = Record<string, QSPrimitive>;

type SerializeOpts = {
  skipNull?: boolean;        // default: true
  skipUndefined?: boolean;   // default: true
  skipEmptyString?: boolean; // default: true
};

const TRUE_VALUES = new Set(["1", "true", "yes", "on"]);
const FALSE_VALUES = new Set(["0", "false", "no", "off"]);

/** Convierte un valor primitivo a string para QS. */
function toStringValue(v: QSPrimitive): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "boolean") return v ? "true" : "false";
  return String(v);
}

/** Crea URLSearchParams desde un objeto plano. */
export function toURLSearchParams(
  obj: QSInput,
  opts: SerializeOpts = {}
): URLSearchParams {
  const {
    skipNull = true,
    skipUndefined = true,
    skipEmptyString = true,
  } = opts;

  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined && skipUndefined) continue;
    if (v === null && skipNull) continue;
    const str = toStringValue(v);
    if (str === null) continue; // ya filtrado por arriba
    if (skipEmptyString && str === "") continue;
    sp.set(k, str);
  }
  return sp;
}

/** Serializa a string "?a=1&b=2" (sin el prefijo "?" por compatibilidad con fetch). */
export function serializeQS(obj: QSInput, opts?: SerializeOpts): string {
  return toURLSearchParams(obj, opts).toString();
}

/** Parsea un querystring a Record<string,string>. */
export function parseQS(qs: string | URLSearchParams): Record<string, string> {
  const sp = typeof qs === "string" ? new URLSearchParams(stripQM(qs)) : qs;
  const out: Record<string, string> = {};
  sp.forEach((v, k) => {
    out[k] = v;
  });
  return out;
}

/** Elimina un posible prefijo '?' del querystring. */
function stripQM(s: string): string {
  if (!s) return s;
  return s[0] === "?" ? s.slice(1) : s;
}

/** Construye una URL con query fusionando la existente con `params` (sobrescribe claves). */
export function withQuery(url: string | URL, params: QSInput, opts?: SerializeOpts): string {
  const u = new URL(url instanceof URL ? url.toString() : url, "http://dummy.base"); // base para paths relativos
  const patch = toURLSearchParams(params, opts);
  patch.forEach((v, k) => u.searchParams.set(k, v));
  // Si se usó base dummy, quitamos el origin al devolver si era relativo
  if (typeof url === "string" && !/^https?:\/\//i.test(url)) {
    return u.pathname + (u.search ? `?${u.searchParams.toString()}` : "") + (u.hash || "");
  }
  return u.toString();
}

/** Fusiona un QS existente con un objeto `patch` y devuelve el QS resultante (string). */
export function mergeQuery(
  current: string | URLSearchParams,
  patch: QSInput,
  opts?: SerializeOpts
): string {
  const sp = typeof current === "string" ? new URLSearchParams(stripQM(current)) : new URLSearchParams(current);
  const add = toURLSearchParams(patch, opts);
  add.forEach((v, k) => sp.set(k, v));
  return sp.toString();
}

/** Devuelve un nuevo URLSearchParams con solo las claves indicadas. */
export function pickQuery(sp: URLSearchParams, keys: string[]): URLSearchParams {
  const out = new URLSearchParams();
  for (const k of keys) {
    const v = sp.get(k);
    if (v !== null) out.set(k, v);
  }
  return out;
}

/** Actualiza en sitio un URLSearchParams con el patch (set/remove según opciones). */
export function updateSearchParams(
  sp: URLSearchParams,
  patch: QSInput,
  opts: SerializeOpts = {}
): URLSearchParams {
  const add = toURLSearchParams(patch, opts);
  // set/update
  add.forEach((v, k) => sp.set(k, v));

  // remove explícito: si el patch tenía claves con null/undefined y NO las saltamos
  // hay que borrarlas. Para mantener compatibilidad, solo borramos si el usuario
  // pasa explícitamente skipNull=false o skipUndefined=false y el valor es null/undefined.
  for (const [k, v] of Object.entries(patch)) {
    if (v === null && opts.skipNull === false) sp.delete(k);
    if (v === undefined && opts.skipUndefined === false) sp.delete(k);
  }
  return sp;
}

/* =========================
 * Helpers de lectura tipada
 * =======================*/

/** Lee string (o default). */
export function getString(sp: URLSearchParams, key: string, def: string | null = null): string | null {
  const v = sp.get(key);
  return v === null ? def : v;
}

/** Lee number seguro (enteros/decimales). Devuelve `def` si NaN. */
export function getNumber(sp: URLSearchParams, key: string, def: number | null = null): number | null {
  const raw = sp.get(key);
  if (raw === null) return def;
  const n = Number(raw);
  return Number.isFinite(n) ? n : def;
}

/** Lee boolean con soporte de 1/0, true/false, yes/no, on/off. */
export function getBoolean(sp: URLSearchParams, key: string, def: boolean | null = null): boolean | null {
  const raw = sp.get(key);
  if (raw === null) return def;
  const v = raw.trim().toLowerCase();
  if (TRUE_VALUES.has(v)) return true;
  if (FALSE_VALUES.has(v)) return false;
  return def;
}

/** Aplica un rango [min,max] a un número; si null/NaN devuelve `fallback`. */
export function clampNumber(n: number | null | undefined, min: number, max: number, fallback: number): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

/** Decodifica una lista separada por comas en array de strings. */
export function getCSV(sp: URLSearchParams, key: string): string[] | null {
  const v = sp.get(key);
  if (v === null) return null;
  const arr = v.split(",").map((s) => s.trim()).filter(Boolean);
  return arr.length ? arr : null;
}

/** Codifica un array simple como CSV y lo fusiona sobre un QS. */
export function setCSV(sp: URLSearchParams, key: string, values: string[] | null | undefined): URLSearchParams {
  if (!values || values.length === 0) {
    sp.delete(key);
    return sp;
  }
  sp.set(key, values.join(","));
  return sp;
}
