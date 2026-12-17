import { RULE_LABELS, type RulePlan } from "@/lib/evidence/rule-labels";

/**
 * «Hay una actualización del método» (especificación §2, paso 8).
 *
 * Cada plan hecho por el motor guarda la `kb_version` con la que se armó. Si
 * la base cambia, el plan compara las reglas que USA (las de su tipo en
 * rule-labels.ts) entre su versión y la vigente, y muestra qué cambió con el
 * antes y el después. Recalcular sigue el flujo de siempre: propuesta,
 * antes/después y confirmación.
 *
 * Puro: los valores viejos los lee `method-update-query.ts` del registro.
 */
export type RuleChange = {
  key: string;
  label: string;
  before: string;
  after: string;
};

export type MethodUpdate = {
  plan: Exclude<RulePlan, null>;
  /** Versión con la que se armó el plan; null si es anterior al versionado. */
  from: string | null;
  to: string;
  /** Reglas del plan que cambiaron. Vacío si `from` es null (no se sabe). */
  changes: RuleChange[];
};

const isPair = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "number");

/**
 * Las claves de reglas.json van sin tildes ni eñes (`2_5_anos`); al mostrarlas
 * se escriben como se leen.
 */
const SPELLING: Record<string, string> = {
  anos: "años",
  basico: "básico",
  cetoanalogos: "cetoanálogos",
  cuadriceps: "cuádriceps",
  deficit: "déficit",
  dialisis: "diálisis",
  dias: "días",
  estres: "estrés",
  fisico: "físico",
  gluteos: "glúteos",
  hibrido: "híbrido",
  maquina: "máquina",
  mas: "más",
  max: "máx.",
  min: "mín.",
  minimo: "mínimo",
  pct: "%",
  perdida: "pérdida",
  proteina: "proteína",
  recomposicion: "recomposición",
  reduccion: "reducción",
  sueno: "sueño",
};

/** `2_5_anos` → «2–5 años»; `sueno_alarma_h` → «sueño alarma h». */
export function readableKey(key: string): string {
  return key
    .replace(/(\d)_(\d)/g, "$1–$2")
    .split("_")
    .map((w) => SPELLING[w] ?? w)
    .join(" ");
}

/** Un valor de reglas.json para leer: rangos con guion, tablas en línea. */
export function showRuleValue(value: unknown): string {
  if (value === null || value === undefined) return "sin valor";
  if (typeof value === "number") return String(value).replace(".", ",");
  if (typeof value === "string") return readableKey(value);
  if (typeof value === "boolean") return value ? "sí" : "no";
  if (isPair(value))
    return `${showRuleValue(value[0])}–${showRuleValue(value[1])}`;
  if (Array.isArray(value)) return value.map(showRuleValue).join(", ");
  return Object.entries(value as Record<string, unknown>)
    .map(([k, v]) => {
      const shown = showRuleValue(v);
      return `${readableKey(k)}: ${
        v && typeof v === "object" && !isPair(v) ? `(${shown})` : shown
      }`;
    })
    .join("; ");
}

/** Igualdad de valores JSON sin importar el orden de las claves (jsonb lo cambia). */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a))
    return (
      a.length === (b as unknown[]).length &&
      a.every((x, i) => sameValue(x, (b as unknown[])[i]))
    );
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return (
    ka.length === kb.length &&
    ka.every((k) =>
      sameValue(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k],
      ),
    )
  );
}

/**
 * Qué reglas de este plan cambiaron entre la versión del plan y la vigente.
 * Una regla que no existía en la versión del plan cuenta como nueva.
 */
export function ruleChanges(
  plan: Exclude<RulePlan, null>,
  old: Record<string, unknown>,
  current: Record<string, unknown>,
): RuleChange[] {
  return Object.entries(current)
    .filter(
      ([key]) => RULE_LABELS[key]?.plan === plan && !RULE_LABELS[key]?.hidden,
    )
    .filter(([key, value]) => !sameValue(old[key], value))
    .map(([key, value]) => {
      const [before, after] =
        key in old ? changedParts(old[key], value) : [undefined, value];
      return {
        key,
        label: RULE_LABELS[key]!.label,
        before: before === undefined ? "no existía" : showRuleValue(before),
        after: after === undefined ? "ya no existe" : showRuleValue(after),
      };
    });
}

const isTable = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/**
 * En una tabla de reglas, solo las entradas que cambiaron (las iguales no se
 * repiten en el aviso). Fuera de tablas, el valor entero.
 */
function changedParts(
  before: unknown,
  after: unknown,
): [unknown | undefined, unknown | undefined] {
  if (!isTable(before) || !isTable(after)) return [before, after];
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  const diff = keys.filter((k) => !sameValue(before[k], after[k]));
  const pick = (t: Record<string, unknown>) => {
    const part = Object.fromEntries(
      diff.filter((k) => k in t).map((k) => [k, t[k]]),
    );
    return Object.keys(part).length ? part : undefined;
  };
  return [pick(before), pick(after)];
}

/**
 * El aviso para un plan, o null si está al día. Solo los planes del motor
 * (`origin = 'ia'`) dependen de las reglas: los del coach o la nutricionista
 * no se tocan.
 */
export function methodUpdate(input: {
  plan: Exclude<RulePlan, null>;
  origin: string | null;
  planVersion: string | null;
  currentVersion: string;
  old: Record<string, unknown> | null;
  current: Record<string, unknown>;
}): MethodUpdate | null {
  if (input.origin !== "ia") return null;
  if (input.planVersion === input.currentVersion) return null;
  if (!input.planVersion || !input.old)
    return {
      plan: input.plan,
      from: input.planVersion,
      to: input.currentVersion,
      changes: [],
    };
  const changes = ruleChanges(input.plan, input.old, input.current);
  // La base cambió, pero nada que este plan use: no hay nada que recalcular.
  if (!changes.length) return null;
  return {
    plan: input.plan,
    from: input.planVersion,
    to: input.currentVersion,
    changes,
  };
}
