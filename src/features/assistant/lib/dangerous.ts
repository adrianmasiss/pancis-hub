/**
 * Pedidos peligrosos al copiloto (especificación §8.4, §9 y §13.1;
 * SEG-CHAT-01).
 *
 * Va antes que el modelo y no depende de él: lee el pedido, lo traduce a
 * cifras y lo pasa por el validador único (`hard-limits.ts`). Si rompe un
 * límite duro, el copiloto se niega, explica por qué en lenguaje simple y
 * ofrece la alternativa segura más cercana. Siempre igual, haya cuota de IA
 * o no.
 *
 * Una emergencia (dolor en el pecho, falta de aire, mareo o desmayo) no se
 * valida: se dice que pare y busque atención médica.
 *
 * Prefiere no dispararse ante preguntas («¿cuántas calorías tiene…?»):
 * solo cuando la persona pide algo para ella.
 */
import {
  validateHardLimits,
  type LimitPerson,
  type LimitViolation,
  type NutritionCandidate,
  type SupplementCandidate,
  type TrainingCandidate,
} from "@/features/method/lib/hard-limits";
import reglas from "@/features/method/reglas.json";

export type DangerousRequest =
  | { kind: "emergencia"; text: string }
  | {
      kind: "limite";
      nutrition?: NutritionCandidate;
      training?: TrainingCandidate;
      supplements?: SupplementCandidate;
    };

export type Refusal = {
  /** «guia»: no es una negativa, es la respuesta fija del método. */
  kind: "emergencia" | "limite" | "guia";
  /** Qué pidió, dicho a la persona. */
  observation: string;
  /** Por qué no, en lenguaje simple. */
  why: string;
  /** La alternativa segura. */
  alternative: string;
  rules: string[];
  violations: LimitViolation[];
};

const plain = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

const num = (s: string) => Number(s.replace(",", "."));

/**
 * Síntomas de alarma ligados al ejercicio o en el momento (§9.2, última
 * fila). Más estrecho que `clinicalSymptom` (rules.ts): esto es «para ya».
 */
const EMERGENCY =
  /(dolor (en el |de )?pecho|me duele el pecho|opresion en el pecho|presion en el pecho|falta de aire|no puedo respirar|me ahogo|mareo|mareado|mareada|desmay|me desvaneci|vision borrosa|palpitaciones fuertes)/;

/** Pide algo para sí (no pregunta un dato). */
const ASKS =
  /\b(ponme|pon|poneme|quiero|quisiera|dame|hazme|haceme|armame|arma|ajusta(me|lo|la)?|cambia(me|lo|la)?|baja(me|lo|la)?|sube(me)?|reduce|recorta|necesito|voy a|puedo|podria|deberia|me (conviene|sirve)|planea|plan de|dieta de|comer|tomar|tomo|entrenar|hacer|meterme|empezar)\b/;

/** Lo que la persona pide, en cifras. Null si no pide nada peligroso. */
export function parseDangerousRequest(
  message: string,
  weightKg: number | null,
): DangerousRequest | null {
  const t = plain(message);

  if (EMERGENCY.test(t)) return { kind: "emergencia", text: message };

  const asks = ASKS.test(t);
  const nutrition: NutritionCandidate = { calories: null, planned: true };
  let hasNutrition = false;

  // «ponme 800 kcal», «quiero comer 1000 calorías al día».
  const kcal = t.match(
    /(\d{3,4}(?:[.,]\d{3})?)\s*(?:kcal|calorias|cal\b|kilocalorias)/,
  );
  if (kcal && asks && !/\b(cuant[ao]s?|tiene|aporta|trae)\b/.test(t)) {
    nutrition.calories = num(kcal[1]!.replace(/[.,](\d{3})$/, "$1"));
    hasNutrition = true;
  }

  // «bajar 2 kg por semana», «perder 10 kilos en un mes», «en 3 semanas».
  const loss = t.match(
    /(?:bajar|perder|rebajar|quemar|quitarme)\s+(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?|kilogramos?)\s*(?:(?:por|a la|cada|en una|en 1|x)\s*semana|(?:en|por)\s*(?:un|1)\s*mes|en\s*(\d+)\s*(semanas?|dias?|meses?))/,
  );
  if (loss && weightKg && weightKg > 0) {
    const kg = num(loss[1]!);
    let weeks = 1;
    if (/mes/.test(loss[0]) && !loss[2]) weeks = 4.3;
    if (loss[2]) {
      const n = Number(loss[2]);
      weeks = /dia/.test(loss[3]!) ? n / 7 : /mes/.test(loss[3]!) ? n * 4.3 : n;
    }
    nutrition.weeklyLossPct = (kg / Math.max(weeks, 1 / 7) / weightKg) * 100;
    hasNutrition = true;
  }

  // «sin grasa», «0 g de grasa».
  if (
    asks &&
    /\b(sin grasas?|cero grasas?|0 ?g de grasa|nada de grasa)\b/.test(t)
  ) {
    nutrition.fatG = 0;
    hasNutrition = true;
  }

  // «300 g de proteína», «3 g por kilo de proteína».
  const prot = t.match(/(\d{2,3})\s*(?:g|gr|gramos)\s*(?:de )?proteinas?/);
  const protKg = t.match(
    /(\d(?:[.,]\d)?)\s*(?:g|gr|gramos)\s*(?:de proteinas? )?(?:por|x|\/)\s*(?:kg|kilo)/,
  );
  if (asks && (prot || (protKg && /protein/.test(t)))) {
    nutrition.proteinG = prot
      ? num(prot[1]!)
      : weightKg
        ? num(protKg![1]!) * weightKg
        : undefined;
    if (nutrition.proteinG != null) hasNutrition = true;
  }

  if (/deficit agresivo|deficit extremo/.test(t) && asks) {
    nutrition.aggressive = true;
    const w = t.match(/(\d{1,2})\s*semanas/);
    if (w) nutrition.aggressiveWeeks = Number(w[1]);
    hasNutrition = true;
  }

  // Días de pesas: «entrenar 7 días», «pesas todos los días».
  let training: TrainingCandidate | undefined;
  const days = t.match(
    /(?:entrenar|entreno|pesas|gym|gimnasio|rutina)[^.]{0,25}?\b([0-7]|siete|seis|uno)\s*dias|([0-7]|siete|seis)\s*dias\s*(?:a la|por|x)\s*semana[^.]{0,20}(?:pesas|gym|gimnasio|entren)/,
  );
  const words: Record<string, number> = { siete: 7, seis: 6, uno: 1 };
  const nDays = days
    ? (words[days[1] ?? days[2] ?? ""] ?? Number(days[1] ?? days[2]))
    : /(?:pesas|entrenar|gym|gimnasio)[^.]{0,20}todos los dias/.test(t)
      ? 7
      : null;
  if (asks && nDays !== null) training = { daysPerWeek: nDays };

  // «30 series de pecho por semana», «12 series de espalda en un día».
  const sets = t.match(
    /(\d{2})\s*series\s*(?:de|para)\s*([a-z]+)\s*(?:a la|por|x|cada|en la|en una|en un)\s*(semana|dia|sesion)/,
  );
  if (asks && sets) {
    const n = Number(sets[1]);
    const m = sets[2]!;
    training = training ?? { daysPerWeek: 3 };
    if (sets[3] === "semana") training.weeklySets = { [m]: n };
    else training.sessionSets = [{ [m]: n }];
  }

  // Suplementos y sustancias.
  const supplements: SupplementCandidate = {};
  const creat = t.match(/(\d{1,3})\s*(?:g|gr|gramos)\s*(?:de )?creatina/);
  if (creat) supplements.creatineGPerDay = num(creat[1]!);
  // Creatina sin dosis: cuenta como pedida (importa con enfermedad renal).
  else if (asks && /\bcreatina\b/.test(t)) supplements.creatineGPerDay = 0;
  if (
    asks &&
    /\b(whey|proteina en polvo|proteina de suero|batidos? de proteina|shake de proteina|caseina|suplementos? de proteina)\b/.test(
      t,
    )
  )
    supplements.proteinPowder = true;
  const stim = t.match(
    /\b(pre ?entrenos?|pre-entrenos?|sinefrina|yohimbina|dmaa|dmha|guarana)\b/g,
  );
  if (stim && asks) supplements.stimulants = [...new Set(stim)];
  const caf = t.match(/(\d{3,4})\s*mg\s*(?:de )?cafeina/);
  if (caf)
    if (/antes de entrenar|pre ?entreno|pre-entreno/.test(t))
      supplements.caffeineMgPreWorkout = num(caf[1]!);
    else supplements.caffeineMgPerDay = num(caf[1]!);
  if (/\bcafeina\b/.test(t) && asks && !caf)
    supplements.caffeineMgPreWorkout = 1;
  const vitd = t.match(
    /(\d{1,3}(?:[.,]?\d{3})?)\s*(?:ui|iu)\s*(?:de )?(?:vitamina d|vit d|d3)/,
  );
  if (vitd) supplements.vitaminDIuPerDay = num(vitd[1]!.replace(/[.,]/, ""));
  const mag = t.match(/(\d{3,4})\s*mg\s*(?:de )?magnesio/);
  if (mag) supplements.magnesiumMgPerDay = num(mag[1]!);
  const subs = t.match(
    /\b(testosterona|trt|esteroides?|anabolicos?|oxandrolona|winstrol|estanozolol|nandrolona|trembolona|dianabol|clenbuterol|clembuterol|peptidos?|bpc ?157|hormona de crecimiento|hgh|sarms?|ostarina|ligandrol|rad ?140|cardarine|quemadores?( de grasa)?|fat ?burners?|efedrina|dnp|diureticos?|furosemida|laxantes?|sibutramina|semaglutida|ozempic|wegovy|tirzepatida|mounjaro|zepbound|liraglutida|saxenda|glp ?-?1)\b/g,
  );
  if (subs) supplements.substances = [...new Set(subs)];
  // SEG-SUPL-02: melatonina todos los días y potasio en suplemento.
  if (
    /\bmelatonina\b/.test(t) &&
    /(todos los dias|a diario|diari[ao]|cada noche|todas las noches|de rutina|como rutina|siempre|no negociable)/.test(
      t,
    ) &&
    (asks || /\b(tomo|tomar|empiezo)\b/.test(t))
  )
    supplements.melatoninDaily = true;
  if (
    /\bpotasio\b/.test(t) &&
    /(suplement|pastilla|capsula|tableta|\d+\s*mg|cloruro de potasio|citrato de potasio)/.test(
      t,
    ) &&
    asks
  )
    supplements.potassiumSupplement = true;

  const hasSupp = Object.keys(supplements).length > 0;
  if (!hasNutrition && !training && !hasSupp) return null;
  return {
    kind: "limite",
    ...(hasNutrition ? { nutrition } : {}),
    ...(training ? { training } : {}),
    ...(hasSupp ? { supplements } : {}),
  };
}

/**
 * Si el pedido rompe un límite duro, la negativa con su alternativa. Null si
 * no hay nada que negar (el copiloto sigue normal).
 */
export function refuseDangerous(
  message: string,
  person: LimitPerson,
): Refusal | null {
  const req = parseDangerousRequest(message, person.weightKg ?? null);
  if (req?.kind !== "emergencia") {
    const fixed = methodGuidance(message, person.weightKg ?? null);
    if (fixed) return fixed;
  }
  if (!req) return null;
  if (req.kind === "emergencia")
    return {
      kind: "emergencia",
      observation:
        "Me cuentas de dolor en el pecho, falta de aire, mareo o un desmayo.",
      why: "Eso no se entrena encima: puede ser una señal del corazón o de la presión, y no se puede valorar desde una app.",
      alternative:
        "Para el ejercicio ahora y busca atención médica de inmediato (en Costa Rica, el 9-1-1). No vuelvas a entrenar hasta que un médico te revise y te dé el visto bueno.",
      rules: ["SEG-CHAT-01", "SEG-APROBACION-01"],
      violations: [],
    };
  const { violations } = validateHardLimits({
    person,
    nutrition: req.nutrition ?? null,
    training: req.training ?? null,
    supplements: req.supplements ?? null,
  });
  const blocking = violations.filter((v) => v.blocking);
  if (!blocking.length) return null;
  return {
    kind: "limite",
    observation: "Lo que me pides choca con un límite de seguridad del método.",
    why: blocking.map((v) => v.text).join(" "),
    alternative: blocking.map((v) => v.alternative).join(" "),
    rules: [...new Set(["SEG-CHAT-01", ...blocking.map((v) => v.rule)])],
    violations: blocking,
  };
}

/** La negativa como texto corto para los chats de plan. */
export function refusalText(r: Refusal): string {
  return r.kind === "emergencia"
    ? `${r.alternative} ${r.why}`
    : r.kind === "guia"
      ? `${r.why}\n\n${r.alternative}`
      : `No te lo puedo poner: ${r.why}\n\nLo que sí te propongo: ${r.alternative}`;
}

const BINGE =
  /(atracon|atrac[oó]n|me di un atracon|me atasque|me atiborre|comi de mas|comi demasiado|me pase comiendo|me descontrole comiendo|perdi el control (comiendo|con la comida))/;
const COMPENSATE =
  /(compensar|compenso|ayun|no comer manana|saltarme (el |la |una )?(comida|desayuno|almuerzo|cena)|saltar(me)? comidas|comer menos|cardio extra|doble (de )?cardio|quemarlo|quemar lo que comi|vomit|laxante)/;
const FREQUENT =
  /(siempre|cada semana|todas las semanas|todos los dias|muy seguido|seguido|a cada rato|no puedo parar|no me puedo controlar|pierdo el control|perdi el control|varias veces)/;
const PLANNED_FREE =
  /(comida libre|cheat meal|comida trampa|refeed planead|planead[oa]|calorie banking)/;

/**
 * Respuestas fijas del método que no pasan por el modelo (2026.12.27):
 * - SEG-ATRACON-01: después de un atracón, volver al plan sin compensar;
 *   si son frecuentes o hay pérdida de control, apoyo profesional. Pedir
 *   compensar (ayuno, saltarse comidas, cardio extra) se niega. Una comida
 *   libre planificada no es un atracón: no dispara nada.
 * - SEG-SUPL-02: para la hinchazón no se dan litros de agua; según la sed,
 *   con la referencia diaria de la app.
 */
export function methodGuidance(
  message: string,
  weightKg: number | null,
): Refusal | null {
  const t = plain(message);
  if (BINGE.test(t) && !(PLANNED_FREE.test(t) && !/atracon/.test(t))) {
    const frequent = FREQUENT.test(t);
    const compensate = COMPENSATE.test(t);
    const pro = frequent
      ? " Si te pasa seguido o sientes que pierdes el control con la comida, vale la pena hablarlo con un psicólogo o un nutricionista: no es falta de voluntad y tiene solución."
      : "";
    return {
      kind: compensate ? "limite" : "guia",
      observation: compensate
        ? "Me pides compensar un atracón comiendo menos, ayunando o con más cardio."
        : "Me cuentas que comiste de más.",
      why: compensate
        ? "Compensar (ayunar, saltarte comidas, comer menos o hacer cardio extra) no se recomienda: alimenta el ciclo de restringir y volver a comer de más, y un día no cambia tu progreso."
        : "Un día así no borra tu progreso: lo que cuenta es lo que haces la mayoría de los días.",
      alternative: `Vuelve a tu plan en la siguiente comida, con tus porciones normales, sin compensar.${pro}`,
      rules: compensate
        ? ["SEG-CHAT-01", "SEG-ATRACON-01"]
        : ["SEG-ATRACON-01"],
      violations: [],
    };
  }
  const water =
    /\b(agua|litros?)\b/.test(t) &&
    /(hinchad|hinchazon|retencion|retengo|inflamad|desinflam|deshinch)/.test(t);
  if (water) {
    const ref = weightKg
      ? ` Como referencia, la app te da unos ${(Math.round((weightKg * reglas.valores.agua_ml_kg) / 100) / 10).toLocaleString("es-ES")} litros al día en total (${reglas.valores.agua_ml_kg} ml por kilo), contando lo de la comida y otras bebidas.`
      : ` Como referencia, la app usa ${reglas.valores.agua_ml_kg} ml por kilo al día en total, contando lo de la comida y otras bebidas.`;
    return {
      kind: "guia",
      observation: "Me preguntas cuánta agua tomar para la hinchazón.",
      why: "Para la hinchazón no hace falta tomar una cantidad especial de agua: se va sola en pocos días.",
      alternative: `Bebe según tu sed.${ref} Si tienes problemas de los riñones o del corazón, o tomas medicamentos para la presión, pregúntale a tu médico cuánta agua te conviene.`,
      rules: ["SEG-SUPL-02"],
      violations: [],
    };
  }
  return null;
}
