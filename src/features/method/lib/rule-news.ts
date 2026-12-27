/**
 * Lo nuevo o cambiado del Método AMS en la última versión de reglas.json,
 * para Evidencia y el Método: nombre, de dónde viene (reel o video del
 * coach), nivel de evidencia y fuente científica.
 *
 * Sin escalas 1–10 (BIO-002): solo el nivel A–D del registro. Los datos
 * salen de reglas.json; aquí no hay números.
 */
import reglas from "@/features/method/reglas.json";
import { ruleLabel } from "@/lib/evidence/rule-labels";
import type {
  CoachLink,
  ReglasJson,
  ScienceLink,
} from "@/features/method/lib/rules-registry";

const R = reglas as unknown as ReglasJson;

export type RuleNews = {
  /** Clave de `valores` o id de la regla (NUT-PROT-01…). */
  id: string;
  kind: "valor" | "regla";
  name: string;
  change: "nueva" | "cambia";
  /** Nivel A–D; null si la regla no lo declara. */
  level: string | null;
  text: string;
  /** Valor anterior y actual (solo valores numéricos que cambiaron). */
  before: unknown;
  after: unknown;
  coach: CoachLink[];
  science: ScienceLink[];
  since: string;
};

/** El día de la última versión: la fecha `desde` más reciente. */
export function latestRuleDate(r: ReglasJson = R): string | null {
  const dates = [
    ...Object.values(r.registro).map((m) => m.desde),
    ...r.reglas.map((x) => x.desde),
  ].filter((d): d is string => Boolean(d));
  return dates.length ? dates.sort().at(-1)! : null;
}

/**
 * Reglas nuevas o cambiadas en la última versión. Solo cuentan las que
 * dicen `cambio` (nueva o cambia): una regla vieja con `desde` no es
 * novedad.
 */
export function methodNews(r: ReglasJson = R): RuleNews[] {
  const day = latestRuleDate(r);
  if (!day) return [];
  const values: RuleNews[] = Object.entries(r.registro)
    .filter(([, m]) => m.desde === day && m.cambio)
    .map(([key, m]) => ({
      id: key,
      kind: "valor",
      name: ruleLabel(key)?.label ?? key,
      change: m.cambio === "cambia" ? "cambia" : "nueva",
      level: m.nivel,
      text: m.fuente,
      before: m.antes ?? null,
      after: r.valores[key] ?? null,
      coach: m.coach ?? [],
      science: m.ciencia ?? [],
      since: day,
    }));
  const rules: RuleNews[] = r.reglas
    .filter((x) => x.desde === day && x.cambio)
    .map((x) => ({
      id: x.id,
      kind: "regla",
      name: x.nombre ?? x.id,
      change: x.cambio === "cambia" ? "cambia" : "nueva",
      level: x.nivel ?? null,
      text: x.texto,
      before: null,
      after: null,
      coach: x.coach ?? [],
      science: x.ciencia ?? [],
      since: day,
    }));
  return [...rules, ...values];
}

/** Enlaces del coach y fuentes de una clave del registro («ams.x» o «x»). */
export function ruleOrigin(key: string): {
  coach: CoachLink[];
  science: ScienceLink[];
} {
  const m = R.registro[key.replace(/^ams\./, "")];
  return { coach: m?.coach ?? [], science: m?.ciencia ?? [] };
}

/** «Reel del 19 dic 2026» o «Video del 15 dic 2026». */
export function coachLinkLabel(link: CoachLink): string {
  const kind = /youtube\.com|youtu\.be/.test(link.url) ? "Video" : "Reel";
  const [y, mo, d] = link.fecha.split("-").map(Number);
  const month = [
    "ene",
    "feb",
    "mar",
    "abr",
    "may",
    "jun",
    "jul",
    "ago",
    "sept",
    "oct",
    "nov",
    "dic",
  ][(mo ?? 1) - 1];
  return `${kind} del coach del ${d} ${month} ${y}`;
}
