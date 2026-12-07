/**
 * Piezas del Método AMS que usa el copiloto: las secciones como fuentes
 * mostrables, la fase del objetivo activo y el «por qué este número» de las
 * cifras que ahora manda el método.
 */
import type { ToolSource } from "@/server/tools/types";
import type { FormulaKey } from "@/features/assistant/lib/grounding";
import type { MethodSection } from "./knowledge";
import { PHASE_LABELS, type MethodPhase } from "./targets";

const METHOD_TITLE_PREFIX = "Método AMS — ";

/** Una sección del método como fuente, para que la persona vea de dónde sale. */
export function methodSectionSource(section: MethodSection): ToolSource {
  return {
    title: `${METHOD_TITLE_PREFIX}${section.title}`,
    year: 2026,
    identifier: `metodo-dsf:${section.id}`,
    evidenceGrade: null,
    population:
      "Pensado sobre todo para hombres adultos que entrenan con pesas",
    limitations: null,
    role: "base",
    note: "Regla del método del coach, la base de las recomendaciones de la app.",
    isProductParameter: false,
  };
}

export function isMethodSource(source: ToolSource): boolean {
  return source.identifier?.startsWith("metodo-dsf:") ?? false;
}

export type MethodPhaseContext = {
  phase: string;
  /** false si el objetivo activo no lo calculó el método (manual, antiguo). */
  fromMethod: boolean;
  bodyFatPercentage: number | null;
} | null;

/** La fase con la que se calculó el objetivo activo, para el copiloto. */
export function describeMethodPhase(
  target: { source: string; calculation_inputs: unknown } | null,
): MethodPhaseContext {
  if (!target) return null;
  const inputs =
    typeof target.calculation_inputs === "object" &&
    target.calculation_inputs !== null
      ? (target.calculation_inputs as Record<string, unknown>)
      : {};
  const phase = inputs.phase as MethodPhase | undefined;
  const fromMethod = inputs.method === "dsf" && phase !== undefined;
  return {
    phase: fromMethod
      ? (PHASE_LABELS[phase] ?? phase)
      : target.source === "manual"
        ? "Objetivos puestos a mano (no los calculó el método)"
        : "Objetivos calculados antes de adoptar el método: proponle recalcularlos en Configuración",
    fromMethod,
    bodyFatPercentage:
      typeof inputs.bodyFatPercentage === "number"
        ? inputs.bodyFatPercentage
        : null,
  };
}

type Explanation = {
  label: string;
  value: string;
  rationale: string;
  limitations: string | null;
  isProductParameter: boolean;
};

/**
 * Las constantes que ahora fija el método. Para ellas, el texto aprobado en
 * `formula_versions` describe la cifra VIEJA y no se usa: el «por qué» sale
 * de aquí, que cita el método y su sección 12 de evidencia.
 */
export const METHOD_EXPLANATIONS: Partial<Record<FormulaKey, Explanation>> = {
  protein_ranges: {
    label: "Proteína",
    value:
      "1,6 g por kg de peso corporal; en déficit moderado, 2,0, y en el agresivo, 2,2",
    rationale:
      "Es la regla del Método AMS: por encima de ~1,6 g/kg la proteína extra no suma músculo, y esas calorías rinden más como carbohidratos. Lo respalda el metaanálisis de Morton et al. 2018 (49 estudios, 1863 personas). En déficit sube a 2,0 (especificación §4.3; Base científica §2: en déficit, 1,9–2,4 g/kg conserva mejor la masa magra).",
    limitations:
      "En déficit con muy poca grasa algunos autores usan más (2,3–3,1 g/kg de masa magra). Calculada sobre el peso total, sobreestima con un IMC alto.",
    isProductParameter: false,
  },
  min_fat_g_per_kg: {
    label: "Grasas",
    value: "20 % de las calorías (nunca menos)",
    rationale:
      "Regla del Método AMS: grasas ~20 % y el resto en carbohidratos, que sostienen el rendimiento y el músculo también en déficit. La Base científica (§3) no la baja de 20 %: si hay que quitar calorías, salen de los carbohidratos.",
    limitations: null,
    isProductParameter: false,
  },
  fiber_g_per_1000_kcal: {
    label: "Fibra",
    value: "15–20 g por cada 1000 kcal",
    rationale:
      "El Método AMS trata la fibra como la proteína: da saciedad, baja las calorías que terminas comiendo y cuida la salud intestinal. Howarth et al. 2001: +14 g al día se asoció con ~10 % menos ingesta.",
    limitations:
      "La relación con menor mortalidad es observacional (Reynolds et al. 2019).",
    isProductParameter: false,
  },
  goal_adjustments: {
    label: "Ajuste por fase",
    value:
      "−500 kcal en déficit; mantenimiento en recomposición y diet break; +150 kcal para empezar un crecimiento limpio",
    rationale:
      "El Método AMS decide la fase por el % de grasa: arriba de ~16 % déficit moderado y largo (~0,5 kg por semana), entre 14 y 16 % déficit o recomposición, y entre 10 y 14 % crecimiento limpio. El déficit se valida con la tendencia de peso, no con la fórmula.",
    limitations:
      "Los +150 kcal son el primer escalón que pone la app; el método dice subir poco a poco cada ~15 días.",
    isProductParameter: false,
  },
  activity_factors: {
    label: "Factor de actividad",
    value:
      "1,4 ligera · 1,55 moderada (7 000–10 000 pasos y 3–4 entrenos) · 1,7 muy activa · 1,8 trabajo físico más entrenos",
    rationale:
      "Mantenimiento inicial = Mifflin-St Jeor × factor (especificación §4.2). Es solo un punto de partida: a las 2–3 semanas manda la recalibración con la tendencia real del peso.",
    limitations:
      "Es una estimación de grupo (claim NUT-002): para una persona puede errar, por eso se recalibra.",
    isProductParameter: true,
  },
  weekly_rate_band_percent: {
    label: "Ritmo de pérdida",
    value: "~0,5 kg por semana",
    rationale:
      "Meta del Método AMS en déficit moderado; más lento cuanto más cerca del 10–12 %. Helms et al. 2014 recomiendan 0,5–1 % del peso por semana para conservar músculo.",
    limitations: null,
    isProductParameter: false,
  },
  rir_by_goal: {
    label: "Intensidad",
    value: "0–2 repeticiones en reserva",
    rationale:
      "El Método AMS entrena al fallo o muy cerca: es el estímulo, no el volumen, lo que hace crecer el músculo.",
    limitations:
      "Refalo et al. 2023: la ventaja de llegar al fallo absoluto es trivial; quedarse a 0–2 RIR basta.",
    isProductParameter: false,
  },
  min_rest_seconds: {
    label: "Descanso entre series",
    value: "3–5 min en compuestos, 2–3 min en aislados",
    rationale:
      "Regla del Método AMS: descansos cortos (40 s) quitan fuerza y músculo. Schoenfeld et al. 2016: 3 min dieron más fuerza y más músculo que 1 min.",
    limitations: "Se estudiaron 3 min; los 5 min son una extensión del coach.",
    isProductParameter: false,
  },
  weekly_set_ranges: {
    label: "Series",
    value:
      "~2 por ejercicio, 3 en músculos prioritarios o si el músculo no llega a ~10 a la semana; 1–2 ejercicios por músculo por día, cada músculo 2–3 veces por semana",
    rationale:
      "El Método AMS busca pocas series efectivas cerca del fallo, sin ejercicios redundantes ni «volumen basura», en 3–4 días por semana. El documento toma ~10 series semanales como punto de partida (ACSM 2026) y el volumen semanal sí importa (Pelland et al. 2026): por eso algunos ejercicios llevan 3.",
    limitations:
      "Schoenfeld et al. 2016: entrenar cada músculo al menos 2 veces por semana es buena práctica; que 3 sea mejor que 2 no está demostrado.",
    isProductParameter: false,
  },
};

export function methodExplanation(key: string): Explanation | null {
  return METHOD_EXPLANATIONS[key as FormulaKey] ?? null;
}

/** true si la cifra la manda el método y no `formula_versions`. */
export function isMethodGoverned(key: string): boolean {
  return key in METHOD_EXPLANATIONS;
}
