/**
 * Piezas del Método AMS que usa el copiloto: las secciones como fuentes
 * mostrables, la fase del objetivo activo y el «por qué este número» de las
 * cifras que ahora manda el método.
 */
import type { ToolSource } from "@/server/tools/types";
import type { FormulaKey } from "@/features/assistant/lib/grounding";
import type { MethodSection } from "./knowledge";
import { PHASE_LABELS, type MethodPhase } from "./targets";
import reglas from "../reglas.json";

// Las cifras del método salen de reglas.json; las de los estudios citados
// (Morton 2018, Helms 2014…) son datos de la cita y se quedan en el texto.
const V = reglas.valores;
const n = (x: number) => x.toLocaleString("es-ES");
const span = (r: readonly number[]) => `${n(r[0]!)}–${n(r[1]!)}`;
const pct = (x: number) => Math.round(x * 100);
const min = (s: number) => s / 60;
const F = V.fase_grasa_pct;
const FA = V.factor_actividad;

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
    value: `${n(V.proteina_g_kg)} g por kg de peso corporal; en déficit moderado, ${V.proteina_deficit_g_kg.toLocaleString("es-ES", { minimumFractionDigits: 1 })}, y en el agresivo o con poca grasa, ${n(V.proteina_agresivo_g_kg)}`,
    rationale: `Es la regla del Método AMS: por encima de ~${n(V.proteina_g_kg)} g/kg la proteína extra no suma músculo, y esas calorías rinden más como carbohidratos. Lo respalda el metaanálisis de Morton et al. 2018 (49 estudios, 1863 personas). En déficit sube a ${n(V.proteina_deficit_g_kg)}, y a ${n(V.proteina_agresivo_g_kg)} con poca grasa o en el agresivo: regla del método dentro del rango de la evidencia (Morton 2018 da la meseta en ~1,6 con intervalo hasta ~2,2, en estudios casi todos fuera de déficit; en déficit, más proteína protege más el músculo, sobre todo en los más delgados: Refalo 2025; Helms 2014).`,
    limitations: `En déficit con muy poca grasa algunos autores usan más (2,3–${n(V.proteina_tope_g_kg_masa_magra)} g/kg de masa magra). Calculada sobre el peso total, sobreestima con un IMC alto.`,
    isProductParameter: false,
  },
  min_fat_g_per_kg: {
    label: "Grasas",
    value: `${pct(V.grasa_pct)} % de las calorías (nunca menos)`,
    rationale: `Regla del Método AMS: grasas ~${pct(V.grasa_pct)} % y el resto en carbohidratos, que sostienen el rendimiento y el músculo también en déficit. La Base científica (§3) no la baja de ${pct(V.grasa_rango_pct[0]!)} %: si hay que quitar calorías, salen de los carbohidratos.`,
    limitations: null,
    isProductParameter: false,
  },
  fiber_g_per_1000_kcal: {
    label: "Fibra",
    value: `${span(V.fibra_g_por_1000kcal)} g por cada 1000 kcal`,
    rationale:
      "El Método AMS trata la fibra como la proteína: da saciedad, baja las calorías que terminas comiendo y cuida la salud intestinal. Howarth et al. 2001: +14 g al día se asoció con ~10 % menos ingesta.",
    limitations:
      "La relación con menor mortalidad es observacional (Reynolds et al. 2019).",
    isProductParameter: false,
  },
  goal_adjustments: {
    label: "Ajuste por fase",
    value: `−${Math.abs(V.deficit_moderado_kcal)} kcal en déficit; mantenimiento en recomposición y diet break; +${V.crecimiento_limpio_kcal} kcal para empezar un crecimiento limpio`,
    rationale: `El Método AMS decide la fase por el % de grasa: arriba de ~${F.deficit_sobre} % déficit moderado y largo (${span(V.ritmo_plan_pct_peso_semana)} % del peso por semana), entre ${F.agresivo_desde} y ${F.deficit_sobre} % déficit o recomposición, y entre ${F.ideal[0]} y ${F.crecimiento_bajo} % crecimiento limpio. El déficit se valida con la tendencia de peso, no con la fórmula.`,
    limitations: `Los +${V.crecimiento_limpio_kcal} kcal son el primer escalón que pone la app; el método dice subir poco a poco cada ~${V.crecimiento_ajuste.cada_dias} días.`,
    isProductParameter: false,
  },
  activity_factors: {
    label: "Factor de actividad",
    value: `${n(FA.base)} ligera · ${n(FA.pasos_y_pesas)} moderada (pasos y ${V.dias_pesas_para_factor} o más entrenos) · ${n(FA.hibrido)} muy activa · ${n(FA.trabajo_fisico)} trabajo físico más entrenos`,
    rationale:
      "Mantenimiento inicial = Mifflin-St Jeor × factor (especificación §4.2). Es solo un punto de partida: a las 2–3 semanas manda la recalibración con la tendencia real del peso.",
    limitations:
      "Es una estimación de grupo (claim NUT-002): para una persona puede errar, por eso se recalibra.",
    isProductParameter: true,
  },
  weekly_rate_band_percent: {
    label: "Ritmo de pérdida",
    value: `${span(V.ritmo_plan_pct_peso_semana)} % del peso por semana`,
    rationale: `Meta del Método AMS en déficit moderado; más lento cuanto más cerca del ${span(F.ideal)} %. Helms et al. 2014 recomiendan 0,5–1 % del peso por semana para conservar músculo.`,
    limitations: null,
    isProductParameter: false,
  },
  rir_by_goal: {
    label: "Intensidad",
    value: `${span(V.rir.base)} repeticiones en reserva`,
    rationale:
      "El Método AMS entrena al fallo o muy cerca: es el estímulo, no el volumen, lo que hace crecer el músculo.",
    limitations:
      "Refalo et al. 2023: la ventaja de llegar al fallo absoluto es trivial; quedarse a 0–2 RIR basta.",
    isProductParameter: false,
  },
  min_rest_seconds: {
    label: "Descanso entre series",
    value: `${span(V.descanso_seg.compuesto.map(min))} min en compuestos, ${span(V.descanso_seg.aislado.map(min))} min en aislados`,
    rationale:
      "Regla del Método AMS: descansos cortos (40 s) quitan fuerza y músculo. Schoenfeld et al. 2016: 3 min dieron más fuerza y más músculo que 1 min.",
    limitations: "Se estudiaron 3 min; los 5 min son una extensión del coach.",
    isProductParameter: false,
  },
  weekly_set_ranges: {
    label: "Series",
    value: `~${V.series_por_ejercicio.base} por ejercicio, ${V.series_por_ejercicio.max} en músculos prioritarios o si el músculo no llega a ~${V.series_semanales_referencia} a la semana; 1–${V.ejercicios_por_musculo_dia_max} ejercicios por músculo por día, cada músculo ${V.frecuencia_min_por_musculo}–${V.frecuencia_max_por_musculo} veces por semana`,
    rationale: `El Método AMS busca pocas series efectivas cerca del fallo, sin ejercicios redundantes ni «volumen basura», en 3–4 días por semana. El documento toma ~${V.series_semanales_referencia} series semanales como punto de partida (ACSM 2026) y el volumen semanal sí importa (Pelland et al. 2026): por eso algunos ejercicios llevan ${V.series_por_ejercicio.max}.`,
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
