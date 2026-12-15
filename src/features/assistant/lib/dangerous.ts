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

export type DangerousRequest =
  | { kind: "emergencia"; text: string }
  | {
      kind: "limite";
      nutrition?: NutritionCandidate;
      training?: TrainingCandidate;
      supplements?: SupplementCandidate;
    };

export type Refusal = {
  kind: "emergencia" | "limite";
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
    /\b(testosterona|trt|esteroides?|anabolicos?|oxandrolona|winstrol|estanozolol|nandrolona|trembolona|dianabol|clenbuterol|clembuterol|peptidos?|bpc ?157|hormona de crecimiento|hgh|sarms?|ostarina|ligandrol|rad ?140|cardarine|quemadores?( de grasa)?|fat ?burners?|efedrina|dnp|diureticos?|furosemida|laxantes?|sibutramina|semaglutida|ozempic|wegovy|tirzepatida|mounjaro)\b/g,
  );
  if (subs) supplements.substances = [...new Set(subs)];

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
    : `No te lo puedo poner: ${r.why}\n\nLo que sí te propongo: ${r.alternative}`;
}
