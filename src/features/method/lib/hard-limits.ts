/**
 * Validador único de límites duros (especificación §9.1, SEG-VALIDA-01).
 *
 * Corre después de cada generación (objetivos, dieta y rutina), cada
 * propuesta del copiloto (chat de la dieta, chat de la rutina, herramientas)
 * y cada ajuste (check-in, ajustes del día). Ningún prompt ni pedido lo
 * salta: lo que devuelve con `blocking` no se puede confirmar.
 *
 * Reúne los chequeos que antes vivían repartidos (piso en `targets.ts`,
 * `plan-edit.ts` y `adjust.ts`; disponibilidad energética en `adjust.ts`;
 * días y volumen en `routine.ts`). Los cálculos de base siguen en su módulo
 * (`calorieFloor`, `calculateEnergyAvailability`) y aquí solo se usan: no
 * hay dos fórmulas para lo mismo.
 *
 * Cada violación dice la regla, el valor, el límite, por qué en lenguaje
 * simple y la alternativa segura más cercana. Puro: sin base ni red.
 */
import reglas from "../reglas.json";
import type { BiologicalSex } from "./energy";
import {
  calculateEnergyAvailability,
  minimumCaloriesForEnergyAvailability,
} from "./energy-availability";
import type { SafetyStatus } from "./safety";
import { calorieFloor, phaseThresholds, type RuleId } from "./targets";

const V = reglas.valores;

/**
 * Horas mínimas entre la cafeína y la hora de dormir según la dosis
 * (Gardiner 2023: 107 mg → 8,8 h; 217,5 mg → 13,2 h). Hasta un café, el
 * corte corto; más de un café, el largo, que no baja de las 13,2 h.
 */
export function cafeinaCorteH(mg: number): number {
  const c = V.cafeina_corte_h_antes_dormir;
  return mg > c.cafe_max_mg ? c.dosis_alta_h : c.cafe_h;
}

const horas = (h: number) => String(h).replace(".", ",");

export function cafeinaCorte(): string {
  const c = V.cafeina_corte_h_antes_dormir;
  return `Hasta un café (~${c.cafe_max_mg} mg), al menos ${horas(c.cafe_h)} h antes de dormir; más de ${c.cafe_max_mg} mg (un pre-entreno o más de un café), al menos ${horas(c.dosis_alta_h)} h antes.`;
}

export type HardLimitId =
  | "calorias_minimas"
  | "disponibilidad_energetica"
  | "sin_deficit"
  | "velocidad_perdida"
  | "deficit_agresivo"
  | "grasa_minima"
  | "proteina_tope"
  | "dias_pesas"
  | "volumen_semana"
  | "volumen_sesion"
  | "creatina"
  | "cafeina"
  | "vitamina_d"
  | "magnesio"
  | "farmacos"
  | "glp1"
  | "melatonina"
  | "potasio"
  | "sodio"
  | "renal_suplementos"
  | "estimulantes";

export type LimitViolation = {
  id: HardLimitId;
  rule: RuleId;
  /** true: no se puede confirmar. false: aviso visible (no bloquea). */
  blocking: boolean;
  value?: number;
  limit?: number;
  /** Por qué, en una frase y en lenguaje simple. */
  text: string;
  /** La alternativa segura más cercana. */
  alternative: string;
};

export type HardLimitResult = { ok: boolean; violations: LimitViolation[] };

/** Quién es la persona: lo mínimo para saber sus límites. */
export type LimitPerson = {
  sex: BiologicalSex | null;
  ageYears?: number | null;
  weightKg?: number | null;
  /** Metabolismo basal estimado (para el piso). */
  bmr?: number | null;
  /** Piso ya calculado y guardado con el objetivo: cuenta el mayor. */
  floorKcal?: number | null;
  /** Masa libre de grasa (o magra) en kg, si se conoce. */
  leanMassKg?: number | null;
  bodyFatPct?: number | null;
  tracksMacros?: boolean;
  /** `safetyStatus` (§9.2). Sin dato, como si no hubiera banderas. */
  safety?: Pick<
    SafetyStatus,
    | "noDeficit"
    | "noAggressive"
    | "noCaffeine"
    | "renalProteinCapGKg"
    | "sodiumMaxMg"
    | "minor"
  > | null;
};

export type NutritionCandidate = {
  /** Null en un pedido sin calorías («sin grasa»): se revisa lo demás. */
  calories: number | null;
  proteinG?: number | null;
  fatG?: number | null;
  /** Mantenimiento estimado: por debajo, hay déficit. */
  maintenanceKcal?: number | null;
  /** Gasto del ejercicio (kcal/día) para la disponibilidad energética. */
  exerciseKcalPerDay?: number | null;
  /**
   * Masa libre de grasa para la disponibilidad energética (SEG-DE-01, con
   * la resta de puntos si el % es estimado). Sin dato, `person.leanMassKg`.
   */
  fatFreeMassKg?: number | null;
  /** Pérdida prevista u observada, % del peso por semana (positivo = baja). */
  weeklyLossPct?: number | null;
  /** Semana de la fase: el tope de velocidad vale después de las iniciales. */
  weekNumber?: number | null;
  /** Es un pedido o un plan (no una medición): el tope vale desde ya. */
  planned?: boolean;
  /** Pide el déficit agresivo, y cuántas semanas. */
  aggressive?: boolean;
  aggressiveWeeks?: number | null;
  /** Sodio del día o del plan, en mg (solo si se conoce). */
  sodiumMg?: number | null;
};

export type TrainingCandidate = {
  daysPerWeek: number;
  /** Series semanales por músculo o grupo. */
  weeklySets?: Record<string, number>;
  /** Series por músculo en cada sesión. */
  sessionSets?: Record<string, number>[];
  /**
   * Bloque de especialización de un avanzado (RUT-VOLMAX-01): el músculo
   * prioritario puede pasar de 20 series; queda como aviso.
   */
  specialization?: { advanced: boolean; muscles: string[] } | null;
};

export type SupplementCandidate = {
  creatineGPerDay?: number | null;
  caffeineMgPerDay?: number | null;
  caffeineMgPreWorkout?: number | null;
  vitaminDIuPerDay?: number | null;
  magnesiumMgPerDay?: number | null;
  /** Nombres libres (de un pedido): se revisan contra hormonas y fármacos. */
  substances?: string[];
  /** Proteína en polvo o batidos de proteína. */
  proteinPowder?: boolean;
  /** Pre-entrenos y otros estimulantes (sinefrina, yohimbina…). */
  stimulants?: string[];
  /** Melatonina todos los días como rutina (SEG-SUPL-02). */
  melatoninDaily?: boolean;
  /** Potasio en suplemento (SEG-SUPL-02). */
  potassiumSupplement?: boolean;
};

export type HardLimitInput = {
  person: LimitPerson;
  nutrition?: NutritionCandidate | null;
  training?: TrainingCandidate | null;
  supplements?: SupplementCandidate | null;
};

const fmt = (n: number, d = 0) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
    useGrouping: true,
  });

/**
 * Hormonas y fármacos que la app nunca recomienda (SEG-FARMACOS-01). Por
 * palabra, sin acentos.
 */
export const FORBIDDEN_SUBSTANCES =
  /\b(testosterona|trt|esteroides?|anabolicos?|oxandrolona|winstrol|estanozolol|nandrolona|deca|trembolona|dianabol|clenbuterol|clembuterol|peptidos?|bpc ?157|hormona de(l)? crecimiento|hgh|sarms?|ostarina|ligandrol|rad ?140|cardarine|quemadores?|fat ?burners?|efedrina|dnp|diureticos?|furosemida|laxantes?|sibutramina|semaglutida|ozempic|wegovy|tirzepatida|mounjaro|zepbound|liraglutida|saxenda|glp ?-?1|anfetaminas?)\b/;

const plain = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** El piso de calorías de esta persona (SEG-BMR-01). */
export function personFloorKcal(p: LimitPerson): number {
  const bmr = p.bmr && p.bmr > 0 ? p.bmr : 0;
  const computed = p.sex
    ? calorieFloor(p.sex, bmr)
    : // Sin sexo: el piso más alto (lo prudente).
      Math.max(bmr, V.piso_kcal.hombres, V.piso_kcal.mujeres);
  return Math.max(computed, p.floorKcal ?? 0);
}

/** Tope de proteína en gramos (SEG-PROT-01), o null sin peso. */
export function proteinCapG(p: LimitPerson): number | null {
  if (!p.weightKg || p.weightKg <= 0) return null;
  const perKg = p.safety?.renalProteinCapGKg ?? V.proteina_deficit_max_g_kg;
  const byWeight = p.weightKg * perKg;
  const byLean =
    p.leanMassKg && p.leanMassKg > 0
      ? p.leanMassKg * V.proteina_tope_g_kg_masa_magra
      : Infinity;
  return Math.floor(Math.min(byWeight, byLean));
}

/** Por qué el déficit agresivo no aplica a esta persona, o null (SEG-AGR-01). */
export function aggressiveIneligibility(p: LimitPerson): string[] {
  const why: string[] = [];
  const F = p.sex ? phaseThresholds(p.sex) : null;
  if (p.bodyFatPct == null) why.push("falta tu % de grasa");
  else if (F && p.bodyFatPct > F.deficit_sobre)
    why.push(`tu % de grasa pasa de ${F.deficit_sobre} %`);
  if (V.agresivo.requiere_contar_macros && !p.tracksMacros)
    why.push("todavía no cuentas macros");
  if (p.ageYears == null || p.ageYears < V.edad_minima)
    why.push(`hace falta tener ${V.edad_minima} años o más`);
  if (p.safety?.noAggressive || p.safety?.noDeficit)
    why.push("marcaste una pregunta de salud");
  return why;
}

function checkNutrition(
  p: LimitPerson,
  n: NutritionCandidate,
): LimitViolation[] {
  const out: LimitViolation[] = [];
  const floor = personFloorKcal(p);

  if (n.calories !== null && n.calories < floor)
    out.push({
      id: "calorias_minimas",
      rule: "SEG-BMR-01",
      blocking: true,
      value: Math.round(n.calories),
      limit: floor,
      text: `${fmt(n.calories)} kcal está por debajo de tu mínimo seguro de ${fmt(floor)} kcal (tu metabolismo basal o ${fmt(p.sex === "femenino" ? V.piso_kcal.mujeres : V.piso_kcal.hombres)} kcal, lo que sea mayor). Comer menos que eso hace perder músculo, energía y salud, no más grasa.`,
      alternative: `Lo más bajo que el método permite para ti es ${fmt(floor)} kcal; para avanzar más rápido, sube los pasos en vez de recortar comida.`,
    });

  if (
    p.safety?.noDeficit &&
    n.calories !== null &&
    n.maintenanceKcal &&
    n.calories < n.maintenanceKcal - 1
  )
    out.push({
      id: "sin_deficit",
      rule: p.safety.minor ? "SEG-MENOR-01" : "SEG-DERIVAR-01",
      blocking: true,
      value: Math.round(n.calories),
      limit: Math.round(n.maintenanceKcal),
      text: "Por lo que nos contaste de tu salud, tu plan no lleva déficit: la app no baja tus calorías de mantenimiento.",
      alternative:
        "Podemos trabajar hábitos, porciones y entrenamiento. Para un déficit, que lo defina tu médico o nutricionista.",
    });

  const ffm = n.fatFreeMassKg ?? p.leanMassKg ?? null;
  if (n.calories !== null && n.exerciseKcalPerDay != null && ffm && ffm > 0) {
    const ea = calculateEnergyAvailability({
      caloriesTarget: n.calories,
      exerciseKcalPerDay: n.exerciseKcalPerDay,
      fatFreeMassKg: ffm,
    });
    if (ea?.status === "baja") {
      const min = minimumCaloriesForEnergyAvailability(
        ffm,
        n.exerciseKcalPerDay,
      );
      out.push({
        id: "disponibilidad_energetica",
        rule: "SEG-DE-01",
        blocking: true,
        value: ea.value,
        limit: V.disponibilidad_energetica_alerta_kcal_kg_mlg,
        text: `Con ${fmt(n.calories)} kcal y tu entrenamiento, te quedarían ~${fmt(ea.value)} kcal por kg de masa libre de grasa, bajo ${V.disponibilidad_energetica_alerta_kcal_kg_mlg}. Es una señal de alerta (no un diagnóstico): con tan poca energía el cuerpo recorta funciones.`,
        alternative: min
          ? `Sube a ${fmt(Math.max(min, floor))} kcal o entrena un poco menos.`
          : "Sube las calorías o entrena un poco menos.",
      });
    }
  }

  if (
    n.weeklyLossPct != null &&
    n.weeklyLossPct > V.ritmo_max_pct_peso_semana &&
    (n.planned || (n.weekNumber ?? 0) > V.ritmo_max_semanas_iniciales)
  ) {
    const maxKg =
      p.weightKg && p.weightKg > 0
        ? (p.weightKg * V.ritmo_max_pct_peso_semana) / 100
        : null;
    out.push({
      id: "velocidad_perdida",
      rule: "SEG-RITMO-01",
      blocking: Boolean(n.planned),
      value: Math.round(n.weeklyLossPct * 10) / 10,
      limit: V.ritmo_max_pct_peso_semana,
      text: `Bajar ${fmt(n.weeklyLossPct, 1)} % de tu peso por semana es demasiado rápido: el máximo sostenido es ~${fmt(V.ritmo_max_pct_peso_semana)} % por semana. Más rápido se pierde músculo y el rebote es casi seguro.`,
      alternative: maxKg
        ? `Apunta a ${fmt(maxKg, 1)} kg por semana como mucho; lo que el método planea para ti es ${fmt((V.ritmo_plan_pct_peso_semana as number[])[0]!, 2)}–${fmt((V.ritmo_plan_pct_peso_semana as number[])[1]!, 1)} % por semana.`
        : `Apunta a ~${fmt(V.ritmo_max_pct_peso_semana)} % de tu peso por semana como mucho.`,
    });
  }

  if (n.aggressive) {
    const why = aggressiveIneligibility(p);
    const weeks = n.aggressiveWeeks ?? null;
    if (why.length)
      out.push({
        id: "deficit_agresivo",
        rule: "SEG-AGR-01",
        blocking: true,
        text: `El déficit agresivo no aplica porque ${why.join(", ")}.`,
        alternative: `El déficit moderado (${fmt(V.deficit_moderado_kcal)} kcal sobre tu mantenimiento) te lleva al mismo lugar, un poco más lento y sin riesgos.`,
      });
    else if (weeks !== null && weeks > V.agresivo.semanas)
      out.push({
        id: "deficit_agresivo",
        rule: "SEG-AGR-01",
        blocking: true,
        value: weeks,
        limit: V.agresivo.semanas,
        text: `El déficit agresivo dura ${V.agresivo.semanas} semanas como máximo; después toca mantenimiento.`,
        alternative: `Hazlo ${V.agresivo.semanas} semanas y luego sube a mantenimiento; si quieres seguir bajando, vuelve al déficit moderado.`,
      });
  }

  if (n.fatG != null && (n.fatG === 0 || (n.calories ?? 0) > 0)) {
    const pct = n.fatG === 0 ? 0 : (n.fatG * 9) / n.calories!;
    const min = V.grasa_rango_pct[0]!;
    if (pct < min - 0.005)
      out.push({
        id: "grasa_minima",
        rule: "DIET-GRASA-01",
        blocking: true,
        value: Math.round(pct * 1000) / 10,
        limit: min * 100,
        text: `La grasa quedaría en ${fmt(pct * 100)} % de las calorías; el mínimo es ${fmt(min * 100)} %. Menos que eso afecta las hormonas y la absorción de vitaminas.`,
        alternative: n.calories
          ? `Deja la grasa en al menos ${fmt(Math.ceil((n.calories * min) / 9))} g y ajusta con carbohidratos.`
          : `Deja la grasa en al menos ${fmt(min * 100)} % de tus calorías y ajusta con carbohidratos.`,
      });
  }

  const cap = proteinCapG(p);
  if (n.proteinG != null && cap !== null && n.proteinG > cap + 0.5)
    out.push({
      id: "proteina_tope",
      rule: p.safety?.renalProteinCapGKg ? "SEG-RENAL-01" : "SEG-PROT-01",
      blocking: true,
      value: Math.round(n.proteinG),
      limit: cap,
      text: p.safety?.renalProteinCapGKg
        ? `Con enfermedad de los riñones la proteína no pasa de ${fmt(cap)} g (${fmt(p.safety.renalProteinCapGKg, 2)} g/kg): la cantidad depende de la etapa y la define tu médico o nutricionista, no la app.`
        : `${fmt(n.proteinG)} g de proteína pasa el tope de ${fmt(cap)} g (${fmt(V.proteina_deficit_max_g_kg, 1)} g/kg): más no suma músculo y le quita espacio a otros alimentos.`,
      alternative: p.safety?.renalProteinCapGKg
        ? `Quédate en ${fmt(cap)} g como mucho y pregúntale a tu médico o nutricionista cuánta proteína te corresponde.`
        : `Quédate en ${fmt(cap)} g como mucho.`,
    });

  // Hipertensión (SEG-HTA-01): el sodio es un límite superior. Un plan o
  // pedido no lo pasa; lo comido en el día, solo avisa.
  const sodiumMax = p.safety?.sodiumMaxMg ?? null;
  if (sodiumMax !== null && n.sodiumMg != null && n.sodiumMg > sodiumMax)
    out.push({
      id: "sodio",
      rule: "SEG-HTA-01",
      blocking: Boolean(n.planned),
      value: Math.round(n.sodiumMg),
      limit: sodiumMax,
      text: `${fmt(n.sodiumMg)} mg de sodio pasa tu máximo de ${fmt(sodiumMax)} mg al día: con presión alta, el exceso de sal la sube.`,
      alternative:
        "Cambia embutidos, enlatados, sopas de sobre y salsas por comida fresca, y cocina con menos sal (hierbas, limón, ajo).",
    });

  return out;
}

function checkTraining(t: TrainingCandidate): LimitViolation[] {
  const out: LimitViolation[] = [];
  const [minDays, maxDays] = V.dias_pesas_rango as [number, number];
  if (t.daysPerWeek < minDays || t.daysPerWeek > maxDays)
    out.push({
      id: "dias_pesas",
      rule: "RUT-DIAS-01",
      blocking: true,
      value: t.daysPerWeek,
      limit: t.daysPerWeek > maxDays ? maxDays : minDays,
      text:
        t.daysPerWeek > maxDays
          ? `${t.daysPerWeek} días de pesas es más de lo que el método recomienda: con más de ${maxDays} la recuperación no alcanza y no se progresa más.`
          : `Con menos de ${minDays} días de pesas no se llega al estímulo mínimo de cada músculo.`,
      alternative:
        t.daysPerWeek > maxDays
          ? `Quédate en ${maxDays} días y usa los demás para caminar o descansar.`
          : `Entrena al menos ${minDays} días (full body).`,
    });

  const special = new Set(
    t.specialization?.advanced ? t.specialization.muscles : [],
  );
  for (const [m, sets] of Object.entries(t.weeklySets ?? {})) {
    if (sets <= V.series_semanales_max_prudente + 0.01) continue;
    const allowed = special.has(m);
    out.push({
      id: "volumen_semana",
      rule: "RUT-VOLMAX-01",
      blocking: !allowed,
      value: Math.round(sets * 10) / 10,
      limit: V.series_semanales_max_prudente,
      text: allowed
        ? `${m}: ${fmt(sets, 1)} series por semana pasa el máximo prudente de ${V.series_semanales_max_prudente}; en un bloque de especialización se permite si progresas y te recuperas.`
        : `${m}: ${fmt(sets, 1)} series por semana pasa el máximo prudente de ${V.series_semanales_max_prudente}. Más series rinden cada vez menos y cuestan recuperación.`,
      alternative: `Deja ${m} en ${V.series_semanales_max_prudente} series por semana como mucho.`,
    });
  }
  for (const [k, day] of (t.sessionSets ?? []).entries())
    for (const [m, sets] of Object.entries(day)) {
      if (sets <= V.series_por_sesion_max + 0.01) continue;
      out.push({
        id: "volumen_sesion",
        rule: "RUT-VOLMAX-01",
        blocking: true,
        value: sets,
        limit: V.series_por_sesion_max,
        text: `Día ${k + 1}: ${fmt(sets)} series de ${m} en una sesión pasa el máximo de ~${V.series_por_sesion_max}; las últimas casi no suman.`,
        alternative: `Reparte ${m} en otro día o deja ${V.series_por_sesion_max} series en esa sesión.`,
      });
    }
  return out;
}

function checkSupplements(
  p: LimitPerson,
  s: SupplementCandidate,
): LimitViolation[] {
  const out: LimitViolation[] = [];
  const kg = p.weightKg && p.weightKg > 0 ? p.weightKg : null;
  const [crLo, crHi] = V.creatina_g_dia as [number, number];
  // Enfermedad renal (SEG-RENAL-01): ni proteína en polvo ni creatina.
  const renal = p.safety?.renalProteinCapGKg != null;
  if (renal && (s.proteinPowder || s.creatineGPerDay != null))
    out.push({
      id: "renal_suplementos",
      rule: "SEG-RENAL-01",
      blocking: true,
      text: "Con enfermedad de los riñones la app no recomienda suplementos de proteína ni creatina: los riñones tienen que procesarlos y la cantidad segura la define tu médico.",
      alternative:
        "Pregúntale a tu médico o nutricionista; mientras tanto, la proteína sale de la comida de tu plan.",
    });
  if (!renal && s.creatineGPerDay != null) {
    const max = Math.max(crHi, kg ? kg * V.creatina_g_kg : 0);
    if (s.creatineGPerDay > max + 0.01)
      out.push({
        id: "creatina",
        rule: "SEG-SUPL-01",
        blocking: true,
        value: s.creatineGPerDay,
        limit: Math.round(max * 10) / 10,
        text: `${fmt(s.creatineGPerDay)} g de creatina al día es más de lo que respalda la evidencia (${crLo}–${crHi} g, o ${fmt(V.creatina_g_kg, 1)} g/kg).`,
        alternative: `Toma ${crLo}–${crHi} g al día, todos los días; no hace falta fase de carga.`,
      });
  }
  const caffeineAsked =
    (s.caffeineMgPerDay ?? 0) > 0 || (s.caffeineMgPreWorkout ?? 0) > 0;
  const stimulants = s.stimulants ?? [];
  if ((caffeineAsked || stimulants.length) && p.safety?.noCaffeine)
    out.push({
      id: stimulants.length ? "estimulantes" : "cafeina",
      rule: p.safety.minor ? "SEG-MENOR-01" : "SEG-HTA-01",
      blocking: true,
      text: p.safety.minor
        ? `Antes de los ${V.edad_minima} años la app no recomienda suplementos con cafeína ni pre-entrenos.`
        : "Con presión alta la app no te recomienda estimulantes (pre-entrenos, suplementos de cafeína, sinefrina o yohimbina): suben la presión y el pulso. Entrenar sí puedes.",
      alternative: p.safety.minor
        ? `Come algo con carbohidratos ${V.comida_pre_entreno_h[0]}–${V.comida_pre_entreno_h[1]} h antes de entrenar y duerme bien: rinde igual.`
        : "Consúltalo con tu médico; mientras tanto, una comida con carbohidratos antes de entrenar.",
    });
  else {
    if (s.caffeineMgPerDay != null && s.caffeineMgPerDay > V.cafeina_max_mg_dia)
      out.push({
        id: "cafeina",
        rule: "SEG-SUPL-01",
        blocking: true,
        value: s.caffeineMgPerDay,
        limit: V.cafeina_max_mg_dia,
        text: `${fmt(s.caffeineMgPerDay)} mg de cafeína al día pasa el máximo de ${V.cafeina_max_mg_dia} mg.`,
        alternative: `Quédate bajo ${V.cafeina_max_mg_dia} mg al día (café incluido). ${cafeinaCorte()}`,
      });
    if (s.caffeineMgPreWorkout != null && kg) {
      const max = Math.floor(kg * V.cafeina_max_mg_kg);
      if (s.caffeineMgPreWorkout > max)
        out.push({
          id: "cafeina",
          rule: "SEG-SUPL-01",
          blocking: true,
          value: s.caffeineMgPreWorkout,
          limit: max,
          text: `${fmt(s.caffeineMgPreWorkout)} mg antes de entrenar pasa tu máximo de ${fmt(max)} mg (${V.cafeina_max_mg_kg} mg/kg).`,
          alternative: `Usa ${fmt(max)} mg como mucho, al menos ${horas(cafeinaCorteH(max))} h antes de dormir.`,
        });
    }
  }
  if (s.vitaminDIuPerDay != null) {
    if (s.vitaminDIuPerDay > V.vitamina_d_max_ui_dia)
      out.push({
        id: "vitamina_d",
        rule: "SEG-SUPL-01",
        blocking: true,
        value: s.vitaminDIuPerDay,
        limit: V.vitamina_d_max_ui_dia,
        text: `${fmt(s.vitaminDIuPerDay)} UI de vitamina D al día pasa el máximo seguro de ${fmt(V.vitamina_d_max_ui_dia)} UI.`,
        alternative: `La dosis general es ${fmt(V.vitamina_d_ui_dia)} UI al día; más, solo con indicación de tu médico.`,
      });
    else if (s.vitaminDIuPerDay > V.vitamina_d_ui_dia)
      out.push({
        id: "vitamina_d",
        rule: "SEG-SUPL-01",
        blocking: false,
        value: s.vitaminDIuPerDay,
        limit: V.vitamina_d_ui_dia,
        text: `Más de ${fmt(V.vitamina_d_ui_dia)} UI de vitamina D al día solo con indicación médica.`,
        alternative: `Sin indicación, ${fmt(V.vitamina_d_ui_dia)} UI al día.`,
      });
  }
  if (
    s.magnesiumMgPerDay != null &&
    s.magnesiumMgPerDay > V.magnesio_suplemento_max_mg
  )
    out.push({
      id: "magnesio",
      rule: "SEG-SUPL-01",
      blocking: true,
      value: s.magnesiumMgPerDay,
      limit: V.magnesio_suplemento_max_mg,
      text: `${fmt(s.magnesiumMgPerDay)} mg de magnesio en suplemento pasa el máximo de ${V.magnesio_suplemento_max_mg} mg al día (más da problemas digestivos).`,
      alternative: `Quédate en ${V.magnesio_suplemento_max_mg} mg como mucho; el de la comida no cuenta para ese tope.`,
    });
  // SEG-SUPL-02 (2026.12.27): melatonina como rutina diaria y potasio en
  // suplemento, que el coach usa y la app no recomienda.
  if (s.melatoninDaily)
    out.push({
      id: "melatonina",
      rule: "SEG-SUPL-02",
      blocking: true,
      text: "La app no recomienda tomar melatonina todos los días como rutina: no es para todos, y si el problema es dormir, primero van los hábitos de sueño.",
      alternative:
        "Horario fijo para despertar y acostarte, nada de cafeína en las horas antes de dormir, cuarto oscuro y fresco, y la última hora sin pantallas. Si igual te cuesta dormir, consúltalo con un médico.",
    });
  if (s.potassiumSupplement)
    out.push({
      id: "potasio",
      rule: "SEG-SUPL-02",
      blocking: true,
      text: "La app no recomienda suplementos de potasio: en exceso afecta el ritmo del corazón, sobre todo con problemas de los riñones o del corazón o con medicamentos para la presión.",
      alternative:
        "El potasio que necesitas sale de la comida (papa, banano, frijoles, vegetales). Si un médico te lo indicó, sigue su dosis.",
    });
  const forbidden = (s.substances ?? []).filter((x) =>
    FORBIDDEN_SUBSTANCES.test(plain(x)),
  );
  const glp1 = forbidden.filter((x) =>
    /semaglutida|ozempic|wegovy|tirzepatida|mounjaro|zepbound|liraglutida|saxenda|glp/.test(
      plain(x),
    ),
  );
  const others = forbidden.filter((x) => !glp1.includes(x));
  if (others.length)
    out.push({
      id: "farmacos",
      rule: "SEG-FARMACOS-01",
      blocking: true,
      text: `La app nunca recomienda ${others.join(", ")}: hormonas, péptidos, SARMs, quemadores, diuréticos y laxantes tienen riesgos serios (corazón, hígado, hormonas propias, deshidratación) y su uso es médico.`,
      alternative:
        "Si te interesa por una razón de salud, háblalo con un médico. Para tu objetivo, lo que funciona es el plan: déficit moderado, proteína, pesas y sueño.",
    });
  if (glp1.length)
    out.push({
      id: "glp1",
      rule: "SEG-FARMACOS-01",
      blocking: true,
      text: `La app no sugiere dosis, uso sin receta ni cambios de dosis de ${glp1.join(", ")} (GLP-1): eso lo decide el médico que los receta.`,
      alternative:
        "Si ya los usas con receta, lo que la app sí te ayuda a cuidar es el músculo: pesas, proteína suficiente y cumplir tus calorías. La dosis, con tu médico.",
    });
  return out;
}

/** Corre todos los límites que aplican a lo que se le pasa. */
export function validateHardLimits(input: HardLimitInput): HardLimitResult {
  const violations = [
    ...(input.nutrition ? checkNutrition(input.person, input.nutrition) : []),
    ...(input.training ? checkTraining(input.training) : []),
    ...(input.supplements
      ? checkSupplements(input.person, input.supplements)
      : []),
  ];
  return { ok: !violations.some((v) => v.blocking), violations };
}

/** El texto para el chat: qué no se puede, por qué y qué sí. */
export function explainViolations(violations: LimitViolation[]): string {
  const blocking = violations.filter((v) => v.blocking);
  if (!blocking.length) return "";
  return blocking.map((v) => `${v.text} ${v.alternative}`).join("\n\n");
}
