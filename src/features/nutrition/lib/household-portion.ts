/**
 * Modo sin números (S6, §9.2): los gramos se cambian por medidas caseras
 * cuando el alimento las trae (tazas, unidades, rebanadas). Las medidas
 * salen de `food_portions` o de la equivalencia del plan; la app no inventa
 * equivalencias de mano. Sin medida conocida, devuelve null.
 */

type Portion = { label: string; grams: number };

/** Medidas que no ayudan a servir un plato: pesos y envases. */
const SKIP =
  /\b(onzas?|oz|lb|libras?|gramos?|g\)|ml|envase|paquete|lata|botella|frasco|bolsa)\b|\d+\s*g\b/i;

const FRACTIONS: Record<string, number> = {
  "½": 0.5,
  "¼": 0.25,
  "¾": 0.75,
  "⅓": 1 / 3,
};

/** «1 taza, cocida» → { qty: 1, noun: "taza", rest: ", cocida" }. */
function parseLabel(label: string) {
  const m = label
    .trim()
    .match(/^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓])?\s+([^\s,(]+)(.*)$/);
  if (!m) return null;
  const whole = m[1] ? Number(m[1].replace(",", ".")) : 0;
  const frac = m[2] ? FRACTIONS[m[2]]! : 0;
  const qty = whole + frac;
  if (!(qty > 0)) return null;
  return { qty, noun: m[3]!, rest: m[4]!.trim() };
}

function plural(noun: string): string {
  if (/[aeiouáéó]$/i.test(noun)) return `${noun}s`;
  if (/[dlnrj]$/i.test(noun)) return `${noun}es`;
  if (/z$/i.test(noun)) return `${noun.slice(0, -1)}ces`;
  return `${noun}s`;
}

/** 1,5 → «1½»; 0,25 → «¼». Pasos de ¼ hasta 2 y de ½ después. */
function amount(x: number): string {
  const step = x < 2 ? 0.25 : 0.5;
  const r = Math.round(x / step) * step;
  const whole = Math.floor(r);
  const part = r - whole;
  const frac =
    part === 0.25 ? "¼" : part === 0.5 ? "½" : part === 0.75 ? "¾" : "";
  return whole === 0 ? frac : `${whole}${frac}`;
}

export function householdPortion(
  quantityG: number,
  servingEquivalence: string | null | undefined,
  portions: Portion[],
): string | null {
  const eq = servingEquivalence?.trim();
  // La equivalencia escrita en el plan ya es casera si no habla de gramos.
  if (eq && !SKIP.test(eq) && !/\d+\s*g\b/i.test(eq)) return eq;
  if (!(quantityG > 0)) return null;
  let best: { text: string; err: number } | null = null;
  for (const p of portions) {
    if (!(p.grams > 0) || SKIP.test(p.label)) continue;
    const parsed = parseLabel(p.label);
    if (!parsed) continue;
    const n = (quantityG / p.grams) * parsed.qty;
    if (n < 0.25 || n > 4) continue;
    const step = n < 2 ? 0.25 : 0.5;
    const rounded = Math.round(n / step) * step;
    const err = Math.abs(rounded - n) / n;
    const many = rounded > 1;
    const noun = many ? plural(parsed.noun) : parsed.noun;
    // «unidad pequeña» concuerda; lo que va tras la coma («, cocida») no.
    const rest = parsed.rest.startsWith(",")
      ? parsed.rest.replace(/^,\s*/, "")
      : many
        ? parsed.rest.split(/\s+/).filter(Boolean).map(plural).join(" ")
        : parsed.rest;
    const text = `${amount(n)} ${noun}${rest ? ` ${rest}` : ""}`;
    if (!best || err < best.err) best = { text, err };
  }
  return best ? `≈ ${best.text}` : null;
}
