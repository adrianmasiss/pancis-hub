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
      "1,6 g por kg de peso corporal (hasta 2,2); en déficit 2,0 g/kg (1,9–2,4), y 2,2 en el déficit agresivo",
    rationale:
      "Base científica §2: por encima de ~1,6 g/kg no hubo más ganancia de músculo en promedio (Morton et al. 2018, 49 estudios), y el intervalo llega a ~2,2. En déficit, más proteína conserva mejor la masa magra (Refalo, Trexler y Helms 2025; ISSN 2017), por eso sube a 2,0.",
    limitations:
      "Es por kilo de peso corporal, no de masa muscular. Calculada sobre el peso total, sobreestima con un IMC alto.",
    isProductParameter: false,
  },
  min_fat_g_per_kg: {
    label: "Grasas",
    value: "20 % de las calorías (nunca menos)",
    rationale:
      "Regla del Método AMS que la Base científica respalda (§3): grasa en 20 % como mínimo y el resto en carbohidratos, que sostienen el rendimiento en sesiones largas. Los recortes de calorías salen de los carbohidratos para no bajar de ese piso.",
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
      "−500 kcal en déficit (0,5–1 % del peso por semana); mantenimiento en recomposición y diet break; +200 kcal para empezar un crecimiento limpio (5–10 % de superávit)",
    rationale:
      "El Método AMS decide la fase por el % de grasa: arriba de ~16 % déficit moderado y largo (~0,5 kg por semana), entre 14 y 16 % déficit o recomposición, y entre 10 y 14 % crecimiento limpio. El déficit se valida con la tendencia de peso, no con la fórmula.",
    limitations:
      "Base científica §1: un superávit de 5–10 % sobre mantenimiento basta; uno mayor suma grasa sin más músculo (Helms et al. 2023). Las pausas de dieta son opcionales: no mejoran el resultado en personas entrenadas.",
    isProductParameter: false,
  },
  activity_factors: {
    label: "Factor de actividad",
    value: "1,4 sedentaria · 1,475 ligera · 1,55 moderada · 1,7 alta",
    rationale:
      "Mantenimiento inicial = Mifflin-St Jeor × factor, como indica el método. Es solo un punto de partida: el mantenimiento real se encuentra con la tendencia de peso de 2 semanas.",
    limitations:
      "El escalón de «ligera» lo añadió la app entre los dos del método.",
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
    value: "0–3 repeticiones en reserva (2–4 si la meta es fuerza máxima)",
    rationale:
      "Base científica §4: la hipertrofia mejora al acercarse al fallo (Robinson et al. 2024), pero llegar al fallo absoluto solo da una ventaja trivial (Refalo et al. 2023).",
    limitations: "El fallo total es opcional y da más fatiga.",
    isProductParameter: false,
  },
  min_rest_seconds: {
    label: "Descanso entre series",
    value: "2–3 min en compuestos, 1–2 min en aislados (siempre más de 60 s)",
    rationale:
      "Base científica §4: menos de 60 s cuesta volumen; 3 min superaron a 1 min en entrenados (Schoenfeld et al. 2016) y pasados ~90 s las diferencias son pequeñas (Singer et al. 2024).",
    limitations: null,
    isProductParameter: false,
  },
  weekly_set_ranges: {
    label: "Series",
    value:
      "10–20 series duras por músculo a la semana (empezar cerca de 10), ~3 por ejercicio y no más de ~6–11 por músculo en una sesión; cada músculo 2–3 veces por semana",
    rationale:
      "Base científica §4 y §11.2: el volumen semanal sí importa, con rendimientos decrecientes (Pelland et al. 2026; Schoenfeld et al. 2017). ~10 series es el punto de partida de la ACSM 2026, no el techo: corrige el máximo de ~10 y las 2 series por ejercicio del coach.",
    limitations:
      "Con el mismo volumen, la frecuencia cambia poco: repartir sirve para que cada serie sea de calidad.",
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
