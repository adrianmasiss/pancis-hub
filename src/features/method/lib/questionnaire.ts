/**
 * El cuestionario del Método AMS (Guía de personalización §2): qué se
 * pregunta, cuáles son obligatorias y qué falta. Una sola definición que
 * pintan el onboarding, la pantalla del teléfono y la de la computadora.
 *
 * Lo que ya vive en columnas del perfil (sexo, edad, peso, altura, días de
 * pesas, pasos, experiencia, alimentos que no come) se pregunta en el
 * onboarding y en Editar perfil; aquí va el resto, en `method_profile`.
 */
import type { MethodProfile } from "./profile";
import { SPORTS } from "./profile";

type Choice<V extends string | number | boolean> = {
  value: V;
  label: string;
  hint?: string;
};

export type Question =
  | {
      key: keyof MethodProfile;
      kind: "choice";
      label: string;
      hint?: string;
      required?: boolean;
      options: Choice<string | number | boolean>[];
      /** Se muestra solo si se cumple. */
      when?: (p: MethodProfile) => boolean;
    }
  | {
      key: keyof MethodProfile;
      kind: "text";
      label: string;
      hint?: string;
      required?: boolean;
      placeholder?: string;
      maxLength?: number;
      when?: (p: MethodProfile) => boolean;
    }
  | {
      key: keyof MethodProfile;
      kind: "number";
      label: string;
      hint?: string;
      required?: boolean;
      min: number;
      max: number;
      step?: number;
      unit?: string;
      when?: (p: MethodProfile) => boolean;
    }
  | {
      key: "eventDate";
      kind: "date";
      label: string;
      hint?: string;
      required?: boolean;
      when?: (p: MethodProfile) => boolean;
    }
  | {
      key: "medical";
      kind: "medical";
      label: string;
      hint?: string;
      required?: boolean;
      when?: (p: MethodProfile) => boolean;
    };

export type QuestionSection = {
  id: string;
  title: string;
  questions: Question[];
};

const YES_NO: Choice<boolean>[] = [
  { value: true, label: "Sí" },
  { value: false, label: "No" },
];

export const MEDICAL_ITEMS: {
  key: keyof NonNullable<MethodProfile["medical"]>;
  label: string;
}[] = [
  { key: "pregnant", label: "Embarazo o lactancia" },
  {
    key: "eatingDisorder",
    label: "Trastorno de la conducta alimentaria (actual o pasado)",
  },
  { key: "medication", label: "Tomo medicación de forma regular" },
  {
    key: "condition",
    label: "Tengo una condición médica (diabetes, corazón, tiroides…)",
  },
];

export const QUESTION_SECTIONS: QuestionSection[] = [
  {
    id: "fase",
    title: "Tu fase",
    questions: [
      {
        key: "currentPhase",
        kind: "choice",
        label: "¿En qué estás ahora?",
        required: true,
        options: [
          { value: "deficit", label: "Déficit (bajando grasa)" },
          { value: "mantenimiento", label: "Mantenimiento" },
          { value: "volumen", label: "Volumen (subiendo)" },
          { value: "ninguna", label: "Ninguna en especial" },
        ],
      },
      {
        key: "phaseSinceMonths",
        kind: "number",
        label: "¿Desde hace cuántos meses?",
        min: 0,
        max: 240,
        unit: "meses",
        when: (p) =>
          p.currentPhase === "deficit" || p.currentPhase === "volumen",
      },
      {
        key: "justFinishedDeficit",
        kind: "choice",
        label: "¿Acabas de terminar un déficit?",
        hint: "Si sí, toca reverse diet antes de otra cosa.",
        options: YES_NO,
        when: (p) => p.currentPhase !== "deficit",
      },
      {
        key: "macrosTracking",
        kind: "choice",
        label: "¿Cuentas calorías y macros?",
        hint: "El déficit agresivo solo se permite si sí los cuentas.",
        required: true,
        options: [
          { value: "si", label: "Sí" },
          { value: "a_veces", label: "A veces" },
          { value: "no", label: "No" },
        ],
      },
      {
        key: "weightTrend",
        kind: "choice",
        label: "Tu peso en las últimas 2–4 semanas",
        options: [
          { value: "bajando", label: "Bajando" },
          { value: "estable", label: "Estable" },
          { value: "subiendo", label: "Subiendo" },
        ],
      },
    ],
  },
  {
    id: "entreno",
    title: "Entrenamiento",
    questions: [
      {
        key: "sessionMinutes",
        kind: "choice",
        label: "¿Cuánto tiempo tienes por sesión?",
        hint: "Si te da igual, el método usa 45–60 min.",
        required: true,
        options: [
          { value: 45, label: "45 min" },
          { value: 60, label: "60 min" },
          { value: 75, label: "75 min" },
          { value: 90, label: "90 min" },
        ],
      },
      {
        key: "equipment",
        kind: "choice",
        label: "¿Con qué entrenas?",
        required: true,
        options: [
          { value: "gym_completo", label: "Gimnasio completo" },
          { value: "basico", label: "Gimnasio básico" },
          { value: "mancuernas", label: "Solo mancuernas" },
          { value: "casa", label: "En casa, sin equipo" },
        ],
      },
      {
        key: "injuries",
        kind: "text",
        label: "Lesiones o molestias",
        hint: "Con tus palabras. Déjalo vacío si no tienes ninguna.",
        placeholder: "Ej.: me molesta la rodilla en las zancadas",
        maxLength: 300,
      },
      {
        key: "sport",
        kind: "choice",
        label: "Además de pesas",
        required: true,
        options: SPORTS.map((s) => ({ value: s.id, label: s.label })),
      },
      {
        key: "sportDetail",
        kind: "text",
        label: "¿Cuál y cada cuánto?",
        placeholder: "Ej.: pádel 2 veces por semana",
        maxLength: 120,
        when: (p) => Boolean(p.sport && p.sport !== "ninguno"),
      },
    ],
  },
  {
    id: "dia",
    title: "Tu día a día",
    questions: [
      {
        key: "stepsCommitment",
        kind: "choice",
        label:
          "¿Te comprometes a 10.000 pasos todos los días (8000 si tienes 60 años o más)?",
        hint: "Con el compromiso tu mantenimiento sube (factor 1,55); sin él se calcula con 1,4 y los pasos quedan como meta.",
        required: true,
        options: YES_NO,
      },
      {
        key: "sleepHours",
        kind: "number",
        label: "¿Cuántas horas duermes por noche?",
        required: true,
        min: 3,
        max: 12,
        step: 0.5,
        unit: "h",
      },
      {
        key: "stress",
        kind: "choice",
        label: "Tu nivel de estrés",
        required: true,
        options: [
          { value: "bajo", label: "Bajo" },
          { value: "medio", label: "Medio" },
          { value: "alto", label: "Alto" },
        ],
      },
      {
        key: "cooking",
        kind: "choice",
        label: "¿Cómo cocinas?",
        required: true,
        options: [
          { value: "meal_prep", label: "Meal prep (varios días)" },
          { value: "diario", label: "Cocino a diario" },
          { value: "no_cocina", label: "No cocino" },
        ],
      },
      {
        key: "eatingOut",
        kind: "choice",
        label: "¿Comes afuera?",
        required: true,
        options: [
          { value: "nunca", label: "Casi nunca" },
          { value: "a_veces", label: "A veces" },
          { value: "seguido", label: "Seguido" },
        ],
      },
      {
        key: "budget",
        kind: "choice",
        label: "Presupuesto para la comida",
        required: true,
        options: [
          { value: "bajo", label: "Ajustado" },
          { value: "medio", label: "Medio" },
          { value: "sin_limite", label: "Sin límite" },
        ],
      },
    ],
  },
  {
    id: "eventos",
    title: "Eventos (opcional)",
    questions: [
      {
        key: "eventLabel",
        kind: "text",
        label: "¿Tienes algo importante pronto?",
        placeholder: "Ej.: boda, viaje, playa",
        maxLength: 80,
      },
      {
        key: "eventDate",
        kind: "date",
        label: "¿Cuándo?",
        when: (p) => Boolean(p.eventLabel?.trim()),
      },
      {
        key: "proactive",
        kind: "choice",
        label: "¿Quieres que el coach te escriba primero en momentos clave?",
        hint: "Máximo un aviso al día: diet break, primera semana, pasos, sueño, cargas o el check-in del domingo.",
        options: YES_NO,
      },
    ],
  },
  {
    id: "salud",
    title: "Salud",
    questions: [
      {
        key: "medical",
        kind: "medical",
        label: "¿Aplica alguna de estas?",
        hint: "Si marcas alguna, la app no arma un plan con déficit y te recomienda hablarlo con un profesional. Nadie más ve esto.",
      },
    ],
  },
];

const ALL = QUESTION_SECTIONS.flatMap((s) => s.questions);

const answered = (p: MethodProfile, q: Question) => {
  const v = p[q.key];
  return v !== undefined && v !== null && v !== "";
};

/** Las preguntas obligatorias que siguen sin respuesta (Guía §2: sin ellas no hay plan). */
export function missingRequired(p: MethodProfile): Question[] {
  return ALL.filter(
    (q) => q.required && (!q.when || q.when(p)) && !answered(p, q),
  );
}

/** Cuántas de las obligatorias están respondidas, para mostrar avance. */
export function requiredProgress(p: MethodProfile): {
  done: number;
  total: number;
} {
  const req = ALL.filter((q) => q.required && (!q.when || q.when(p)));
  return { done: req.filter((q) => answered(p, q)).length, total: req.length };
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
