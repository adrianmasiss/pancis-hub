/**
 * Los cuestionarios del Método AMS (especificación §3): qué se pregunta en
 * cada momento (tabla 3.0), cuáles son obligatorias, qué falta y el resumen
 * «Esto entendí de ti». Una sola definición que pintan el registro, la
 * pantalla del teléfono y la de la computadora (`question-flow.tsx`).
 *
 * Las preguntas llevan el número de la especificación (`n`): 1–18
 * obligatorias, 19–28 opcionales, S1–S6 de seguridad y «6.4» las extra.
 */
import reglas from "../reglas.json";
import { ageOn, RESTRICTIONS, type ProfileAnswers } from "./answers";
import {
  EXPERIENCE,
  GOALS,
  INJURY_ZONES,
  PRIORITY_GROUPS,
  SPORTS,
  MEDICAL_CONDITIONS,
  WEEKDAYS,
  type MethodProfile,
} from "./profile";
import { SAFETY_QUESTIONS, type SafetyKey } from "./safety";

/** Pregunta 5: de dónde sale el % de grasa (todo menos DEXA es estimación). */
export const BODY_FAT_METHOD_LABELS = {
  bia: "bioimpedancia",
  marina: "cinta, método de la Marina",
  dexa: "DEXA",
  otro: "estimado",
} as const;

export type QuestionnaireKind = "registro" | "rutina" | "dieta" | "extra";

type Choice = { value: string | number | boolean; label: string; sub?: string };

export type InputSpec =
  | { type: "choice"; options: Choice[]; grid?: boolean }
  | {
      type: "multi";
      options: Choice[];
      max?: number;
      /** Opción que deja la lista vacía («Ninguna», «Equilibrado»). */
      none?: string;
    }
  | {
      type: "number";
      min: number;
      max: number;
      step?: number;
      unit?: string;
      placeholder?: string;
    }
  | {
      type: "text";
      placeholder?: string;
      maxLength: number;
      multiline?: boolean;
    }
  | { type: "date" }
  | { type: "days" }
  | { type: "schedule" }
  | { type: "yesno" }
  | { type: "bodyfat" }
  | { type: "marks" }
  | { type: "inventory" };

export type Question = {
  /** Campo de `ProfileAnswers` que escribe (o id del control compuesto). */
  key: keyof ProfileAnswers | SafetyKey | "inventory";
  /** Número de la especificación. */
  n: string;
  label: string;
  hint?: string;
  input: InputSpec;
  required?: boolean | ((a: ProfileAnswers) => boolean);
  /** Se muestra solo si se cumple (preguntas adaptativas, §3.0). */
  when?: (a: ProfileAnswers) => boolean;
  /** Error de validación, o null. */
  validate?: (a: ProfileAnswers) => string | null;
};

export type QuestionStep = {
  id: string;
  title: string;
  help?: string;
  /** Paso opcional: se ofrece una vez y se puede saltar. */
  optional?: boolean;
  questions: Question[];
};

/** Lo que necesita el flujo para saber si el inventario está completo. */
export type FlowContext = {
  /** Lugares con inventario guardado o precargado. */
  inventoryLocations?: ("gimnasio" | "casa")[];
};

const V = reglas.valores as unknown as {
  edad_minima: number;
  edad_max_valida: number;
  sesion_minutos_opciones: number[];
  prioridades_max: number;
  dias_pesas_rango: [number, number];
  dias_5_requiere_meses_experiencia: number;
};

const YES_NO: Choice[] = [
  { value: true, label: "Sí" },
  { value: false, label: "No" },
];

const isFemale = (a: ProfileAnswers) => a.biologicalSex === "femenino";
const hasSport = (a: ProfileAnswers) =>
  Boolean(a.sport && a.sport !== "ninguno");
const fast = (a: ProfileAnswers) => a.pace === "rapido";

// ───────────────────────────────────────────────────────── preguntas

const Q = {
  displayName: {
    key: "displayName",
    n: "—",
    label: "¿Cómo te llamamos?",
    input: { type: "text", maxLength: 60, placeholder: "Tu nombre" },
    required: true,
  },
  sex: {
    key: "biologicalSex",
    n: "1",
    label: "Sexo biológico",
    hint: "Cambia la fórmula del gasto y los umbrales de grasa de cada fase.",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "masculino", label: "Hombre" },
        { value: "femenino", label: "Mujer" },
      ],
    },
    required: true,
  },
  birthDate: {
    key: "birthDate",
    n: "2",
    label: "Fecha de nacimiento",
    hint: "La edad se calcula sola.",
    input: { type: "date" },
    required: true,
    validate: (a) => {
      if (!a.birthDate || Number.isNaN(Date.parse(a.birthDate)))
        return "Escribe una fecha válida.";
      const age = ageOn(a.birthDate);
      if (age < V.edad_minima)
        return `Pancis Hub es para personas de ${V.edad_minima} años o más.`;
      if (age > V.edad_max_valida) return "Revisa la fecha.";
      return null;
    },
  },
  height: {
    key: "heightCm",
    n: "3",
    label: "Estatura",
    input: { type: "number", min: 100, max: 250, unit: "cm" },
    required: true,
  },
  weight: {
    key: "weightKg",
    n: "4",
    label: "Peso actual",
    hint: "Después se actualiza solo con cada registro en Progreso.",
    input: { type: "number", min: 30, max: 300, step: 0.1, unit: "kg" },
    required: true,
  },
  bodyFat: {
    key: "bodyFatPct",
    n: "5",
    label: "% de grasa",
    hint: "Decide la fase. Si no lo sabes, no pasa nada: se estima con medidas y se marca como aproximado.",
    input: { type: "bodyfat" },
    required: true,
  },
  job: {
    key: "job",
    n: "16",
    label: "¿Cómo es tu día?",
    input: {
      type: "choice",
      options: [
        { value: "sentado", label: "Sentado casi todo el día" },
        { value: "de_pie", label: "De pie o caminando bastante" },
        { value: "fisico", label: "Trabajo físico" },
      ],
    },
    required: true,
  },
  steps: {
    key: "dailySteps",
    n: "16",
    label: "Pasos al día, si los sabes",
    hint: "Del teléfono o el reloj. Si no, déjalo vacío.",
    input: {
      type: "number",
      min: 0,
      max: 50000,
      step: 500,
      unit: "pasos",
      placeholder: "8000",
    },
  },
  restrictions: {
    key: "restrictions",
    n: "17",
    label: "¿Algo que no comes?",
    hint: "Se excluye en todos los planes y sustituciones.",
    input: {
      type: "multi",
      none: "Como de todo",
      options: RESTRICTIONS.map((r) => ({ value: r.id, label: r.label })),
    },
    required: true,
  },
  allergies: {
    key: "allergies",
    n: "17",
    label: "Alergias o intolerancias",
    input: {
      type: "text",
      maxLength: 200,
      placeholder: "Ej.: maní, camarones",
    },
  },
  otherRestrictions: {
    key: "otherRestrictions",
    n: "17",
    label: "Otras restricciones",
    input: { type: "text", maxLength: 200, placeholder: "Ej.: no como res" },
  },
  goal: {
    key: "goal",
    n: "6",
    label: "¿Cuál es tu objetivo principal?",
    hint: "Se cruza con tu % de grasa para proponer la fase.",
    input: {
      type: "choice",
      options: GOALS.map((g) => ({ value: g.id, label: g.label })),
    },
    required: true,
  },
  pace: {
    key: "pace",
    n: "7",
    label: "¿Qué ritmo prefieres?",
    input: {
      type: "choice",
      options: [
        {
          value: "sostenible",
          label: "Sostenible",
          sub: "Lo que más se mantiene",
        },
        {
          value: "rapido",
          label: "Lo más rápido posible y seguro",
          sub: "Solo si cumples las condiciones del método",
        },
      ],
    },
    required: true,
  },
  experience: {
    key: "experience",
    n: "8",
    label: "¿Cuánta experiencia tienes entrenando?",
    hint: "Define el volumen, el rango de reps y qué tan técnicos son los ejercicios.",
    input: {
      type: "choice",
      options: EXPERIENCE.map((e) => ({ value: e.id, label: e.label })),
    },
    required: true,
  },
  daysCount: {
    key: "trainingDaysPerWeek",
    n: "9",
    label: "¿Cuántos días de pesas por semana?",
    input: {
      type: "choice",
      grid: true,
      options: range(V.dias_pesas_rango[0], V.dias_pesas_rango[1]).map((d) => ({
        value: d,
        label: String(d),
      })),
    },
    required: true,
    validate: (a) =>
      a.trainingDaysPerWeek === V.dias_pesas_rango[1] &&
      a.experience === "menos_6_meses"
        ? `Con menos de ${V.dias_5_requiere_meses_experiencia} meses entrenando el método recomienda 3–4 días. Puedes seguir con ${V.dias_pesas_rango[1]}, pero con poco volumen por sesión.`
        : null,
  },
  days: {
    key: "trainingDays",
    n: "10",
    label: "¿Qué días puedes entrenar?",
    hint: "Ordena las sesiones y deja descanso entre las exigentes.",
    input: { type: "days" },
    required: true,
    validate: (a) => {
      const n = a.trainingDaysPerWeek;
      const picked = a.trainingDays?.length ?? 0;
      if (!n) return null;
      return picked < n ? `Elige al menos ${n} días.` : null;
    },
  },
  minutes: {
    key: "sessionMinutes",
    n: "11",
    label: "¿Cuánto dura cada sesión?",
    input: {
      type: "choice",
      grid: true,
      // Cada opción es el límite alto de su tramo (pregunta 11).
      options: V.sesion_minutos_opciones.map((v, i, all) => ({
        value: v,
        label: `${i ? all[i - 1] : v - (all[1]! - all[0]!)}–${v} min`,
      })),
    },
    required: true,
  },
  location: {
    key: "location",
    n: "12",
    label: "¿Dónde entrenas?",
    input: {
      type: "choice",
      options: [
        { value: "gimnasio", label: "Gimnasio" },
        { value: "casa", label: "Casa" },
        {
          value: "ambos",
          label: "Ambos",
          sub: "Por ejemplo, gimnasio entre semana y casa el fin de semana",
        },
      ],
    },
    required: true,
  },
  inventory: {
    key: "inventory",
    n: "12",
    label: "¿Con qué equipo cuentas?",
    hint: "Parte de un preajuste y marca o desmarca lo que tengas. Solo se usan ejercicios con equipo que tengas.",
    input: { type: "inventory" },
    required: true,
    when: (a) => Boolean(a.location),
  },
  injuries: {
    key: "injuryZones",
    n: "13",
    label: "¿Alguna lesión o dolor?",
    hint: "La rutina evita o cambia los ejercicios que la carguen.",
    input: {
      type: "multi",
      none: "Ninguna",
      options: INJURY_ZONES.map((z) => ({ value: z.id, label: z.label })),
    },
    required: true,
  },
  injuryMovements: {
    key: "injuryMovements",
    n: "13",
    label: "¿Qué movimientos te molestan?",
    input: {
      type: "text",
      maxLength: 300,
      placeholder: "Ej.: press por encima de la cabeza",
    },
    when: (a) => (a.injuryZones?.length ?? 0) > 0,
  },
  priorities: {
    key: "priorities",
    n: "14",
    label: "¿Qué grupos quieres priorizar?",
    hint: `Hasta ${V.prioridades_max}. Reciben más series y más días a la semana.`,
    input: {
      type: "multi",
      none: "Equilibrado",
      max: V.prioridades_max,
      options: PRIORITY_GROUPS.map((g) => ({ value: g.id, label: g.label })),
    },
    required: true,
  },
  sport: {
    key: "sport",
    n: "15",
    label: "¿Haces cardio o algún deporte?",
    input: {
      type: "choice",
      options: SPORTS.map((s) => ({ value: s.id, label: s.label })),
    },
    required: true,
  },
  sportDetail: {
    key: "sportDetail",
    n: "15",
    label: "¿Cuál?",
    input: { type: "text", maxLength: 120, placeholder: "Ej.: pádel, bici" },
    when: hasSport,
  },
  sportDays: {
    key: "sportDaysPerWeek",
    n: "15",
    label: "¿Cuántos días por semana?",
    input: {
      type: "choice",
      grid: true,
      options: range(1, 7).map((d) => ({ value: d, label: String(d) })),
    },
    required: true,
    when: hasSport,
  },
  /** D-P9-06: con sus días, el deporte se suma en ellos y no va pierna pesada el día antes. */
  sportWeekdays: {
    key: "sportWeekdays",
    n: "15",
    label: "¿Qué días lo haces?",
    hint: "Opcional. Esos días sumamos tu deporte a las calorías y no ponemos pierna pesada el día antes.",
    input: { type: "days" },
    when: (a) => a.sport === "deporte" || a.sport === "correr",
  },
  sportIntensity: {
    key: "sportIntensity",
    n: "15",
    label: "¿Qué tan intenso?",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "baja", label: "Suave" },
        { value: "moderada", label: "Moderado" },
        { value: "alta", label: "Intenso" },
      ],
    },
    required: true,
    when: hasSport,
  },
  meals: {
    key: "mealsPerDay",
    n: "18",
    label: "¿Cuántas comidas al día?",
    input: {
      type: "choice",
      grid: true,
      options: [3, 4, 5, 6].map((m) => ({ value: m, label: String(m) })),
    },
    required: true,
  },
  schedule: {
    key: "schedule",
    n: "18",
    label: "Tu horario",
    hint: "Para ubicar la comida antes y después de entrenar.",
    input: { type: "schedule" },
    required: true,
  },
  currentPhase: {
    key: "currentPhase",
    n: "—",
    label: "¿En qué estás ahora?",
    input: {
      type: "choice",
      options: [
        { value: "deficit", label: "Déficit (bajando grasa)" },
        { value: "mantenimiento", label: "Mantenimiento" },
        { value: "volumen", label: "Volumen (subiendo)" },
        { value: "ninguna", label: "Ninguna en especial" },
      ],
    },
  },
  justFinishedDeficit: {
    key: "justFinishedDeficit",
    n: "—",
    label: "¿Acabas de terminar un déficit?",
    hint: "Si sí, toca salir del déficit poco a poco antes de otra cosa.",
    input: { type: "choice", grid: true, options: YES_NO },
    when: (a) => a.currentPhase !== "deficit",
  },
  stepsCommitment: {
    key: "stepsCommitment",
    n: "16",
    label: "¿Te comprometes a la meta de pasos diaria?",
    hint: "Con el compromiso tu mantenimiento sube; sin él, los pasos quedan como meta del plan.",
    input: { type: "choice", grid: true, options: YES_NO },
    required: true,
  },
  macrosFast: {
    key: "macrosTracking",
    n: "24",
    label: "¿Cuentas calorías y macros?",
    hint: "El déficit rápido solo se permite si los cuentas.",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "si", label: "Sí" },
        { value: "a_veces", label: "A veces" },
        { value: "no", label: "No" },
      ],
    },
    required: true,
    when: fast,
  },
  sleepFast: {
    key: "sleepHours",
    n: "22",
    label: "¿Cuántas horas duermes?",
    input: { type: "number", min: 3, max: 12, step: 0.5, unit: "h" },
    required: true,
    when: fast,
  },
  stressFast: {
    key: "stress",
    n: "23",
    label: "Tu nivel de estrés",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "bajo", label: "Bajo" },
        { value: "medio", label: "Medio" },
        { value: "alto", label: "Alto" },
      ],
    },
    required: true,
    when: fast,
  },
  // ────────────────────────── opcionales (19–28)
  waist: {
    key: "waistCm",
    n: "19",
    label: "Cintura",
    hint: "Con cintura y cuello se estima el % de grasa si no lo sabes.",
    input: { type: "number", min: 40, max: 250, step: 0.5, unit: "cm" },
  },
  neck: {
    key: "neckCm",
    n: "19",
    label: "Cuello",
    input: { type: "number", min: 20, max: 70, step: 0.5, unit: "cm" },
  },
  marks: {
    key: "marks",
    n: "20",
    label: "Tus marcas actuales",
    hint: "Peso y reps en 2–3 ejercicios: las cargas iniciales salen de datos reales.",
    input: { type: "marks" },
  },
  liked: {
    key: "exercisesLiked",
    n: "21",
    label: "Ejercicios que te gustan",
    input: {
      type: "text",
      maxLength: 200,
      placeholder: "Ej.: hip thrust, dominadas",
    },
  },
  disliked: {
    key: "exercisesDisliked",
    n: "21",
    label: "Ejercicios que no te gustan",
    input: { type: "text", maxLength: 200, placeholder: "Ej.: burpees" },
  },
  sleep: {
    key: "sleepHours",
    n: "22",
    label: "Horas de sueño",
    input: { type: "number", min: 3, max: 12, step: 0.5, unit: "h" },
    when: (a) => !fast(a),
  },
  sleepQuality: {
    key: "sleepQuality",
    n: "22",
    label: "¿Cómo duermes?",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "buena", label: "Bien" },
        { value: "regular", label: "Regular" },
        { value: "mala", label: "Mal" },
      ],
    },
  },
  stress: {
    key: "stress",
    n: "23",
    label: "Tu nivel de estrés",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "bajo", label: "Bajo" },
        { value: "medio", label: "Medio" },
        { value: "alto", label: "Alto" },
      ],
    },
    when: (a) => !fast(a),
  },
  macros: {
    key: "macrosTracking",
    n: "24",
    label: "¿Cuentas calorías y macros?",
    hint: "Decide si el plan va en gramos o en porciones.",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "si", label: "Sí" },
        { value: "a_veces", label: "A veces" },
        { value: "no", label: "No" },
      ],
    },
    when: (a) => !fast(a),
  },
  cooking: {
    key: "cooking",
    n: "25",
    label: "¿Cómo cocinas?",
    input: {
      type: "choice",
      options: [
        { value: "diario", label: "Cocino a diario" },
        { value: "meal_prep", label: "Meal prep (varios días)" },
        { value: "no_cocina", label: "No cocino" },
      ],
    },
  },
  budget: {
    key: "budget",
    n: "26",
    label: "Presupuesto para la comida",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "bajo", label: "Bajo" },
        { value: "medio", label: "Medio" },
        { value: "sin_limite", label: "Alto" },
      ],
    },
  },
  eatingOut: {
    key: "eatingOut",
    n: "27",
    label: "¿Cuántas veces comes fuera por semana?",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "nunca", label: "0–1" },
        { value: "a_veces", label: "2–3" },
        { value: "seguido", label: "4 o más" },
      ],
    },
  },
  alcohol: {
    key: "alcoholPerWeek",
    n: "28",
    label: "Bebidas con alcohol por semana",
    input: { type: "number", min: 0, max: 60, unit: "bebidas" },
  },
  /** §4.3: la grasa va del 20 al 35 % según preferencia y saciedad. */
  fat: {
    key: "fatPreferencePct",
    n: "4.3",
    label: "¿Qué parte de tus calorías prefieres en grasa?",
    hint: `El método usa ${Math.round(reglas.valores.grasa_pct * 100)} %. Si te sacia más comer con algo más de grasa, puedes subirla hasta ${Math.round((reglas.valores.grasa_rango_pct[1] ?? reglas.valores.grasa_pct) * 100)} %; los carbohidratos bajan lo mismo.`,
    input: {
      type: "number",
      min: Math.round(
        (reglas.valores.grasa_rango_pct[0] ?? reglas.valores.grasa_pct) * 100,
      ),
      max: Math.round(
        (reglas.valores.grasa_rango_pct[1] ?? reglas.valores.grasa_pct) * 100,
      ),
      unit: "%",
      placeholder: String(Math.round(reglas.valores.grasa_pct * 100)),
    },
  },
  /** §4.3: con mucha grasa, la proteína puede calcularse con el peso meta. */
  goalWeight: {
    key: "goalWeightKg",
    n: "4.3",
    label: "Peso meta, si tienes uno",
    hint: "Opcional. Con mucha grasa, la proteína se calcula con el mayor entre tu peso meta y tu masa magra, para no inflarla ni dejarla baja.",
    input: { type: "number", min: 30, max: 300, step: 0.1, unit: "kg" },
  },
  /** SEG-DE-01: cuánto dura tu deporte, para estimar su gasto. */
  sportMinutes: {
    key: "sportMinutes",
    n: "15",
    label: "¿Cuánto dura normalmente tu deporte o cardio?",
    hint: "Opcional. Sin este dato usamos la duración de tu sesión de pesas.",
    input: { type: "number", min: 10, max: 300, step: 5, unit: "min" },
    when: hasSport,
  },
  /** SEG-DE-01 y decisión 6: el gasto de un reloj o una app cuenta al 50–75 %. */
  watchKcal: {
    key: "watchExerciseKcalPerDay",
    n: "4.6",
    label: "Gasto del ejercicio que marca tu reloj o app",
    hint: `Opcional, promedio por día. Los relojes suelen sobreestimar: contamos solo el ${reglas.valores.reloj_cuenta_pct.map((x) => Math.round(x * 100)).join("–")} %. Si lo pones, reemplaza nuestra estimación.`,
    input: { type: "number", min: 0, max: 3000, step: 10, unit: "kcal" },
  },
  // ────────────────────────── extra (§6.4)
  trainingStyle: {
    key: "trainingStyle",
    n: "6.4",
    label: "¿Qué prefieres entrenar?",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "maquinas", label: "Máquinas" },
        { value: "libre", label: "Peso libre" },
        { value: "mixto", label: "Mixto" },
      ],
    },
  },
  sessionStyle: {
    key: "sessionStyle",
    n: "6.4",
    label: "¿Cómo te gustan las sesiones?",
    input: {
      type: "choice",
      options: [
        { value: "cortas", label: "Cortas e intensas" },
        { value: "largas", label: "Largas y con calma" },
        { value: "indistinto", label: "Me da igual" },
      ],
    },
  },
  feared: {
    key: "fearedExercises",
    n: "6.4",
    label: "Ejercicios que no sabes hacer o te dan miedo",
    hint: "Se dejan para más adelante y la app te los enseña.",
    input: { type: "text", maxLength: 200, placeholder: "Ej.: peso muerto" },
  },
  eventLabel: {
    key: "eventLabel",
    n: "6.4",
    label: "¿Tienes algo importante con fecha?",
    hint: "Boda, viaje, competencia, playa.",
    input: {
      type: "text",
      maxLength: 80,
      placeholder: "Ej.: viaje a la playa",
    },
  },
  eventDate: {
    key: "eventDate",
    n: "6.4",
    label: "¿Cuándo?",
    input: { type: "date" },
    when: (a) => Boolean(a.eventLabel?.trim()),
  },
  typicalMeals: {
    key: "typicalMeals",
    n: "6.4",
    label: "Tus comidas típicas de la semana",
    hint: "El desayuno de siempre, el almuerzo de oficina, la salida del viernes.",
    input: { type: "text", maxLength: 300, multiline: true },
  },
  cycle: {
    key: "cycleTracking",
    n: "6.4",
    label: "¿Quieres registrar tu ciclo menstrual?",
    hint: "Ayuda a explicar subidas de peso por agua. No cambia tus calorías.",
    input: { type: "choice", grid: true, options: YES_NO },
    when: isFemale,
  },
  chronotype: {
    key: "chronotype",
    n: "6.4",
    label: "¿Cuándo tienes más energía?",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "manana", label: "De mañana" },
        { value: "noche", label: "De noche" },
        { value: "indistinto", label: "Igual" },
      ],
    },
  },
  motivation: {
    key: "motivation",
    n: "6.4",
    label: "¿Qué te mueve más?",
    input: {
      type: "choice",
      grid: true,
      options: [
        { value: "salud", label: "Salud" },
        { value: "estetica", label: "Estética" },
        { value: "rendimiento", label: "Rendimiento" },
        { value: "confianza", label: "Confianza" },
      ],
    },
  },
} satisfies Record<string, Question>;

/** Las 6 preguntas de seguridad (S3 solo a mujeres). */
const SAFETY: Question[] = SAFETY_QUESTIONS.map((s) => ({
  key: s.key,
  n: s.key.toUpperCase(),
  label: s.label,
  hint: s.hint,
  input: { type: "yesno" },
  required: true,
  when: s.onlyFemale ? isFemale : undefined,
}));

/**
 * Seguimiento de S1/S2 (§9.2): casillas sin detalles, para los casos que
 * cambian el plan (diabetes con hipoglucemiantes, hipertensión, riñón).
 */
const CONDITIONS: Question = {
  key: "medicalConditions",
  n: "S1·S2",
  label: "¿Alguna de estas aplica a ti?",
  hint: "Solo las que cambian lo que te proponemos. Marca las que apliquen.",
  input: {
    type: "multi",
    options: MEDICAL_CONDITIONS.map((c) => ({
      value: c.id,
      label: c.label,
      ...("hint" in c ? { sub: c.hint } : {}),
    })),
    none: "Ninguna de estas",
  },
  required: (a) => Boolean(a.safety?.s1 || a.safety?.s2),
  when: (a) => Boolean(a.safety?.s1 || a.safety?.s2),
};

/**
 * Enfermedad renal (SEG-RENAL-01): la proteína la indica su médico o
 * nutricionista según la etapa; la app no la calcula. Sin cifra, el tope
 * prudente de reglas.json.
 */
const KDOQI = reglas.valores.proteina_renal_kdoqi_g_kg as Record<
  string,
  number[]
>;
const RENAL_PROTEIN: Question = {
  key: "renalProteinGKg",
  n: "S1·S2",
  label: "¿Cuánta proteína te indicó tu médico o nutricionista?",
  hint: `En gramos por kilo de peso. Depende de la etapa de la enfermedad, por eso no la calculamos. Si no te la han indicado, déjalo vacío: usamos como máximo ${String(reglas.valores.proteina_renal_max_sin_indicacion_g_kg).replace(".", ",")} g/kg hasta que la tengas.`,
  input: {
    type: "number",
    min: Math.min(...Object.values(KDOQI).flat()),
    max: Math.max(...Object.values(KDOQI).flat()),
    step: 0.05,
    unit: "g/kg",
  },
  when: (a) =>
    Boolean(a.safety?.s1 || a.safety?.s2) &&
    (a.medicalConditions ?? []).includes("renal"),
};

/** S6 (§9.2): el modo sin números viene encendido; la persona puede apagarlo. */
const NO_NUMBERS: Question = {
  key: "noNumbersMode",
  n: "S6",
  label: "¿Prefieres que la app no te muestre calorías ni peso?",
  hint: "Te guiamos con hábitos y porciones. Puedes cambiarlo cuando quieras.",
  input: {
    type: "choice",
    options: [
      { value: true, label: "Sí, sin números", sub: "Recomendado" },
      { value: false, label: "Prefiero ver los números" },
    ],
  },
  when: (a) => a.safety?.s6 === true,
};

const SAFETY_STEP: QuestionStep = {
  id: "salud",
  title: "Tu salud",
  help: "Solo sí o no. Nadie más lo ve. Un «sí» no te deja fuera: ajusta lo que la app te propone y te sugiere hablarlo con un profesional.",
  questions: [...SAFETY, CONDITIONS, RENAL_PROTEIN, NO_NUMBERS],
};

// ───────────────────────────────────────────────────────── momentos (tabla 3.0)

export const STEPS: Record<QuestionnaireKind, QuestionStep[]> = {
  registro: [
    {
      id: "tu",
      title: "Sobre ti",
      questions: [Q.displayName, Q.sex, Q.birthDate, Q.height],
    },
    {
      id: "cuerpo",
      title: "Tu cuerpo hoy",
      questions: [Q.weight, Q.bodyFat],
    },
    { id: "dia", title: "Tu día", questions: [Q.job, Q.steps] },
    {
      id: "comida",
      title: "Tu comida",
      questions: [Q.restrictions, Q.allergies, Q.otherRestrictions],
    },
    SAFETY_STEP,
  ],
  rutina: [
    SAFETY_STEP,
    { id: "objetivo", title: "Tu objetivo", questions: [Q.goal] },
    { id: "experiencia", title: "Tu experiencia", questions: [Q.experience] },
    { id: "dias", title: "Tus días", questions: [Q.daysCount, Q.days] },
    { id: "tiempo", title: "Tu tiempo", questions: [Q.minutes] },
    {
      id: "equipo",
      title: "Dónde y con qué",
      questions: [Q.location, Q.inventory],
    },
    {
      id: "lesiones",
      title: "Lesiones",
      questions: [Q.injuries, Q.injuryMovements],
    },
    { id: "prioridades", title: "Prioridades", questions: [Q.priorities] },
    {
      id: "deporte",
      title: "Cardio o deporte",
      questions: [
        Q.sport,
        Q.sportDetail,
        Q.sportDays,
        Q.sportWeekdays,
        Q.sportIntensity,
      ],
    },
    {
      id: "afinar",
      title: "Para afinar",
      help: "Opcional. Mejora la precisión de la rutina.",
      optional: true,
      questions: [
        Q.marks,
        Q.liked,
        Q.disliked,
        Q.sleep,
        Q.sleepQuality,
        Q.stress,
      ],
    },
  ],
  dieta: [
    SAFETY_STEP,
    {
      id: "objetivo",
      title: "Tu objetivo",
      questions: [Q.goal, Q.pace, Q.macrosFast, Q.sleepFast, Q.stressFast],
    },
    {
      id: "fase",
      title: "Dónde estás",
      questions: [Q.currentPhase, Q.justFinishedDeficit, Q.stepsCommitment],
    },
    { id: "comidas", title: "Tus comidas", questions: [Q.meals, Q.schedule] },
    {
      id: "afinar",
      title: "Para afinar",
      help: "Opcional. Mejora la precisión de la dieta.",
      optional: true,
      questions: [
        Q.waist,
        Q.neck,
        Q.macros,
        Q.cooking,
        Q.budget,
        Q.eatingOut,
        Q.alcohol,
        Q.fat,
        Q.goalWeight,
        Q.sportMinutes,
        Q.watchKcal,
      ],
    },
  ],
  extra: [
    {
      id: "entreno",
      title: "Tu entreno",
      optional: true,
      questions: [
        Q.marks,
        Q.trainingStyle,
        Q.sessionStyle,
        Q.feared,
        Q.chronotype,
      ],
    },
    {
      id: "vida",
      title: "Tu vida",
      optional: true,
      questions: [
        Q.eventLabel,
        Q.eventDate,
        Q.typicalMeals,
        Q.motivation,
        Q.cycle,
      ],
    },
    {
      id: "medidas",
      title: "Tus medidas",
      optional: true,
      questions: [Q.waist, Q.neck],
    },
  ],
};

// ───────────────────────────────────────────────────────── lógica

function range(a: number, b: number): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

export function isVisible(q: Question, a: ProfileAnswers): boolean {
  return !q.when || q.when(a);
}

export function isRequired(q: Question, a: ProfileAnswers): boolean {
  return typeof q.required === "function" ? q.required(a) : Boolean(q.required);
}

export function valueOf(q: Question, a: ProfileAnswers): unknown {
  if (q.key === "inventory") return undefined;
  if (/^s[1-6]$/.test(q.key)) return a.safety?.[q.key as SafetyKey];
  return a[q.key as keyof ProfileAnswers];
}

export function isAnswered(
  q: Question,
  a: ProfileAnswers,
  ctx: FlowContext = {},
): boolean {
  if (q.input.type === "inventory") {
    const need = a.location === "ambos" ? ["gimnasio", "casa"] : [a.location];
    return need.every((l) =>
      (ctx.inventoryLocations ?? []).includes(l as "gimnasio" | "casa"),
    );
  }
  if (q.input.type === "bodyfat")
    return a.bodyFatPct !== undefined || a.bodyFatUnknown === true;
  if (q.input.type === "schedule")
    return Boolean(a.schedule?.wake && a.schedule?.train && a.schedule?.sleep);
  const v = valueOf(q, a);
  if (Array.isArray(v)) return true;
  return v !== undefined && v !== null && v !== "";
}

/** Error que impide seguir (respondida pero inválida), o null. */
export function errorOf(q: Question, a: ProfileAnswers): string | null {
  if (!isVisible(q, a)) return null;
  if (q.key === "trainingDaysPerWeek") return null; // es un aviso, no un error
  return q.validate?.(a) ?? null;
}

/** Aviso que no impide seguir (por ejemplo, 5 días siendo principiante). */
export function warningOf(q: Question, a: ProfileAnswers): string | null {
  if (q.key !== "trainingDaysPerWeek" || !isVisible(q, a)) return null;
  return q.validate?.(a) ?? null;
}

export function visibleQuestions(step: QuestionStep, a: ProfileAnswers) {
  return step.questions.filter((q) => isVisible(q, a));
}

/** El paso está listo para seguir: obligatorias respondidas y sin errores. */
export function stepComplete(
  step: QuestionStep,
  a: ProfileAnswers,
  ctx: FlowContext = {},
): boolean {
  return visibleQuestions(step, a).every(
    (q) =>
      (!isRequired(q, a) || isAnswered(q, a, ctx)) &&
      (!isAnswered(q, a, ctx) || !errorOf(q, a)),
  );
}

/** Las obligatorias sin respuesta de un cuestionario. */
export function missingFor(
  kind: QuestionnaireKind,
  a: ProfileAnswers,
  ctx: FlowContext = {},
): Question[] {
  return STEPS[kind].flatMap((s) =>
    visibleQuestions(s, a).filter(
      (q) => isRequired(q, a) && !isAnswered(q, a, ctx),
    ),
  );
}

/**
 * Qué pasos recorrer (§3.0, «¿algo cambió?»): solo los que tienen algo
 * obligatorio sin responder. Si es la primera vez (nunca confirmó este
 * cuestionario y falta algo), también los opcionales, que se pueden saltar.
 * Si no falta nada, la lista queda vacía y se va directo al resumen.
 */
export function stepsToWalk(
  kind: QuestionnaireKind,
  a: ProfileAnswers,
  ctx: FlowContext = {},
): QuestionStep[] {
  const steps = STEPS[kind];
  if (kind === "extra") return steps;
  const missing = steps.filter((s) => !s.optional && !stepComplete(s, a, ctx));
  if (missing.length === 0) return [];
  const firstTime = !a.confirmedAt?.[kind as "registro" | "rutina" | "dieta"];
  return steps.filter(
    (s) => missing.includes(s) || (firstTime && s.optional === true),
  );
}

// ───────────────────────────────────────────────────────── «Esto entendí de ti»

const fmt = (n: number, d = 0) =>
  n.toLocaleString("es-CR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: d,
  });

const labelOf = (q: Question, v: unknown) =>
  q.input.type === "choice" || q.input.type === "multi"
    ? q.input.options.find((o) => o.value === v)?.label
    : undefined;

/** Una respuesta en palabras, o null si no hay nada que decir. */
export function describe(
  q: Question,
  a: ProfileAnswers,
  ctx: FlowContext = {},
): string | null {
  const v = valueOf(q, a);
  switch (q.input.type) {
    case "choice":
      return v === undefined ? null : (labelOf(q, v) ?? String(v));
    case "multi": {
      if (!Array.isArray(v)) return null;
      if (v.length === 0) return q.input.none ?? "Ninguna";
      return v.map((x) => labelOf(q, x) ?? String(x)).join(", ");
    }
    case "number":
      return typeof v === "number"
        ? `${fmt(v, 1)}${q.input.unit ? ` ${q.input.unit}` : ""}`
        : null;
    case "text":
      return typeof v === "string" && v.trim() ? v.trim() : null;
    case "date":
      if (typeof v !== "string" || !v) return null;
      return q.key === "birthDate"
        ? `${ageOn(v)} años`
        : new Date(`${v}T00:00:00`).toLocaleDateString("es-CR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          });
    case "days": {
      const picked = Array.isArray(v) ? (v as string[]) : [];
      return picked.length
        ? WEEKDAYS.filter((d) => picked.includes(d.id))
            .map((d) => d.label.slice(0, 3).toLowerCase())
            .join(", ")
        : null;
    }
    case "schedule": {
      const s = a.schedule;
      if (!s) return null;
      const parts = [
        s.wake && `te levantas ${s.wake}`,
        s.train && `entrenas ${s.train}`,
        s.sleep && `duermes ${s.sleep}`,
      ].filter(Boolean);
      return parts.length ? parts.join(" · ") : null;
    }
    case "yesno":
      return v === undefined ? null : v ? "Sí" : "No";
    case "bodyfat":
      if (a.bodyFatPct !== undefined) {
        const from =
          a.bodyFatSource === "inbody"
            ? "InBody"
            : a.bodyFatMethod
              ? BODY_FAT_METHOD_LABELS[a.bodyFatMethod]
              : null;
        return `${fmt(a.bodyFatPct, 1)} %${from ? ` (${from})` : ""}`;
      }
      return a.bodyFatUnknown ? "No lo sé (se estima)" : null;
    case "marks":
      return a.marks?.length
        ? a.marks
            .map((m) => `${m.exercise} ${fmt(m.kg, 1)} kg × ${m.reps}`)
            .join(" · ")
        : null;
    case "inventory": {
      const n = ctx.inventoryLocations?.length ?? 0;
      return n ? "Inventario listo" : null;
    }
  }
}

export type SummaryRow = {
  stepId: string;
  title: string;
  lines: string[];
};

/**
 * El resumen «Esto entendí de ti» (§3.0): una fila por paso con lo que
 * respondió. La seguridad se resume sin detalles.
 */
export function summaryFor(
  kind: QuestionnaireKind,
  a: ProfileAnswers,
  ctx: FlowContext & { inventorySummary?: string } = {},
): SummaryRow[] {
  return STEPS[kind].flatMap((step) => {
    if (step.id === "salud") {
      const qs = visibleQuestions(step, a);
      // Solo S1–S6 cuentan como «sí»; lo opcional (modo sin números) no falta.
      const yes = qs.filter(
        (q) => /^s[1-6]$/.test(q.key) && valueOf(q, a) === true,
      ).length;
      const unanswered = qs.filter(
        (q) => isRequired(q, a) && !isAnswered(q, a),
      ).length;
      return [
        {
          stepId: step.id,
          title: step.title,
          lines: [
            unanswered
              ? `Faltan ${unanswered} respuestas`
              : yes
                ? "Marcaste algo: el plan será prudente y te sugerimos hablarlo con un profesional"
                : "Todo en orden",
          ],
        },
      ];
    }
    const lines = visibleQuestions(step, a).flatMap((q) => {
      if (q.input.type === "inventory")
        return ctx.inventorySummary ? [ctx.inventorySummary] : [];
      const d = describe(q, a, ctx);
      return d ? [d] : [];
    });
    if (lines.length === 0 && step.optional) return [];
    return [
      {
        stepId: step.id,
        title: step.title,
        lines: lines.length ? lines : ["Sin responder"],
      },
    ];
  });
}

// ───────────────────────────────────────────────────────── perfil completo (§6.4)

/** Las opcionales que cuentan para «perfil completo al X %». */
export function completeness(a: ProfileAnswers): {
  done: number;
  total: number;
  pct: number;
} {
  const qs = [
    ...STEPS.extra.flatMap((s) => s.questions),
    Q.liked,
    Q.disliked,
    Q.sleepQuality,
    Q.cooking,
    Q.budget,
    Q.eatingOut,
    Q.alcohol,
    { ...Q.sleep, when: undefined },
    { ...Q.stress, when: undefined },
    { ...Q.macros, when: undefined },
  ].filter((q, i, all) => all.findIndex((x) => x.key === q.key) === i);
  const visible = qs.filter((q) => isVisible(q, a));
  const done = visible.filter((q) => isAnswered(q, a)).length;
  return {
    done,
    total: visible.length,
    pct: visible.length ? Math.round((done / visible.length) * 100) : 100,
  };
}

// ───────────────────────────────────────────────────────── compatibilidad

/**
 * Las obligatorias de la rutina y la dieta sin respuesta. Lo usan Perfil
 * (teléfono y computadora) para el aviso «Faltan N respuestas».
 */
export function missingRequired(
  a: ProfileAnswers,
  ctx: FlowContext = {},
): Question[] {
  const seen = new Set<string>();
  return [...missingFor("rutina", a, ctx), ...missingFor("dieta", a, ctx)]
    .filter((q) => q.key !== "inventory")
    .filter((q) => (seen.has(q.key) ? false : (seen.add(q.key), true)));
}

const INJURY_WORDS: [RegExp, string][] = [
  [/rodill/, "rodilla"],
  [/hombr/, "hombro"],
  [/(espalda baja|lumbar|zona baja)/, "espalda baja"],
  [/(espalda alta|dorsal|trapecio)/, "espalda alta"],
  [/(cuello|cervical)/, "cuello"],
  [/codo/, "codo"],
  [/muñeca|muneca/, "muñeca"],
  [/cadera/, "cadera"],
  [/tobillo/, "tobillo"],
  [/(pie|plantar|fascitis)/, "pie"],
  [/(isquio|femoral)/, "isquiotibiales"],
  [/(pectoral|pecho)/, "pecho"],
];

/**
 * Lesiones como lista a partir de lo que escribió (Guía §2.1: «texto libre
 * → lista»). Por palabras clave, sin IA: barato y siempre igual.
 */
export function injuryListFrom(text: string | undefined): string[] {
  const t = (text ?? "").toLowerCase();
  if (!t.trim() || /^(ningun|nada|no\b|ninguna)/.test(t.trim())) return [];
  const found = INJURY_WORDS.filter(([re]) => re.test(t)).map(([, n]) => n);
  return [...new Set(found)];
}

/**
 * Zonas de la pregunta 13 + movimientos → la lista que leen los filtros de
 * lesiones de hoy (`injuryRulesFor`, con nombres como «espalda baja»).
 */
export function injuryListFromZones(p: MethodProfile): string[] {
  const zones = (p.injuryZones ?? [])
    .filter((z) => z !== "otra")
    .map((z) => INJURY_ZONES.find((x) => x.id === z)!.label.toLowerCase());
  return [...new Set([...zones, ...injuryListFrom(p.injuryMovements)])];
}
