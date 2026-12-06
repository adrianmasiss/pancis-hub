/**
 * Rutinas generadas por IA: el cuestionario, los candidatos que se le ofrecen
 * y la validación de lo que devuelve. Todo puro, para probarlo sin la IA.
 *
 * La rutina parte de una plantilla del Método AMS (R1–R17) elegida por las
 * respuestas, y la IA la adapta al catálogo y a la persona. Sólo puede elegir
 * ejercicios de la lista que se le da (por su referencia corta), y lo que
 * devuelve se recorta a los límites del método antes de guardar: nunca se
 * guarda un número fuera de rango.
 */
import { z } from "zod";
import { GRUPOS_MUSCULARES } from "./library-groups";

export const OBJETIVOS = [
  { id: "hipertrofia", label: "Ganar músculo", short: "Músculo" },
  { id: "fuerza", label: "Ganar fuerza", short: "Fuerza" },
  { id: "recomposicion", label: "Recomposición", short: "Recomposición" },
  { id: "resistencia", label: "Resistencia", short: "Resistencia" },
] as const;

export const NIVELES = [
  { id: "principiante", label: "Principiante" },
  { id: "intermedio", label: "Intermedio" },
  { id: "avanzado", label: "Avanzado" },
] as const;

/** Equipo del cuestionario → valores del catálogo. */
export const EQUIPOS = [
  {
    id: "gimnasio",
    label: "Gimnasio completo",
    catalogo: [
      "barra",
      "mancuernas",
      "polea",
      "maquina",
      "kettlebell",
      "banda",
      "balon",
      "cuerda",
      "rueda",
      "rodillo",
    ],
  },
  { id: "mancuernas", label: "Mancuernas", catalogo: ["mancuernas"] },
  { id: "barra", label: "Barra y discos", catalogo: ["barra"] },
  {
    id: "maquinas",
    label: "Máquinas y poleas",
    catalogo: ["maquina", "polea"],
  },
  { id: "kettlebell", label: "Kettlebell", catalogo: ["kettlebell"] },
  { id: "bandas", label: "Bandas", catalogo: ["banda"] },
] as const;

export const questionnaireSchema = z.object({
  /** Nombre que el usuario le pone; vacío, lo propone la IA. */
  name: z.string().trim().max(80).optional(),
  /**
   * Ya no se pregunta: el Método AMS entrena igual (hipertrofia, cerca del
   * fallo) en cualquier fase. Se conserva por compatibilidad con rutinas
   * guardadas y clientes viejos.
   */
  goal: z
    .enum(["hipertrofia", "fuerza", "recomposicion", "resistencia"])
    .default("hipertrofia"),
  /** El método no pasa de 4 días de pesas; 2 es la semana complicada. */
  daysPerWeek: z.number().int().min(2).max(4),
  sessionMinutes: z.number().int().min(30).max(90).default(60),
  sport: z.enum(["ninguno", "cardio", "deporte", "correr"]).default("ninguno"),
  lagging: z
    .enum(["ninguno", "brazos", "torso_v", "pierna_gluteo"])
    .default("ninguno"),
  level: z.enum(["principiante", "intermedio", "avanzado"]),
  equipment: z
    .array(
      z.enum([
        "gimnasio",
        "mancuernas",
        "barra",
        "maquinas",
        "kettlebell",
        "bandas",
      ]),
    )
    .max(6),
  limitations: z.string().trim().max(300).default(""),
  /**
   * «Notas para la IA» del último paso. Se guardan en el perfil (las usa
   * también el copiloto); sin ellas se usan las ya guardadas.
   */
  notes: z.string().max(2000).optional(),
  emphasis: z
    .array(z.enum(GRUPOS_MUSCULARES.map((g) => g.id) as [string, ...string[]]))
    .max(4),
});

export type Questionnaire = z.infer<typeof questionnaireSchema>;
/** Lo que manda la interfaz: los campos con valor por defecto son opcionales. */
export type QuestionnaireInput = z.input<typeof questionnaireSchema>;

/** Equipo del cuestionario que equivale a tener un gimnasio con máquinas. */
const CON_MAQUINAS = new Set(["gimnasio", "maquinas"]);

/**
 * Qué plantilla del Método AMS toca, con la «Regla de elección» del documento
 * de plantillas: con 3 días R1 (R9 si es principiante, R7 si hay poco tiempo,
 * R15 sin máquinas); con 4 días R2, o R3–R5 si hay un grupo rezagado; con
 * deporte R6 o R17; con 2 sesiones R16.
 */
export function pickMethodTemplate(
  q: Pick<
    Questionnaire,
    | "daysPerWeek"
    | "level"
    | "equipment"
    | "sessionMinutes"
    | "sport"
    | "lagging"
  >,
): { id: string; why: string } {
  const sinMaquinas =
    q.equipment.length > 0 && !q.equipment.some((e) => CON_MAQUINAS.has(e));
  if (q.sport === "correr" && q.daysPerWeek <= 2)
    return {
      id: "R17",
      why: "Corres: 2 días de pesas que complementan la carrera.",
    };
  if (q.daysPerWeek <= 2)
    return {
      id: "R16",
      why: "Con 2 sesiones por semana, la rutina para mantener músculo con poco acceso al gimnasio.",
    };
  if (q.sport !== "ninguno" && q.daysPerWeek === 3)
    return {
      id: "R6",
      why: "Combinas pesas con deporte o cardio: 3 días de pesas que dejan progresar en ambos.",
    };
  if (sinMaquinas)
    return {
      id: "R15",
      why: "Sin máquinas: la versión solo con mancuernas.",
    };
  if (q.daysPerWeek === 3) {
    if (q.level === "principiante")
      return {
        id: "R9",
        why: "Primeros meses en el gimnasio: full body de 3 días con máquinas.",
      };
    if (q.sessionMinutes <= 45)
      return { id: "R7", why: "Sesiones cortas: el express de 45 min." };
    return {
      id: "R1",
      why: "3 días: el full body del protocolo del coach.",
    };
  }
  if (q.lagging === "brazos")
    return { id: "R3", why: "4 días con énfasis en brazos." };
  if (q.lagging === "torso_v")
    return { id: "R4", why: "4 días con énfasis en hombros y espalda." };
  if (q.lagging === "pierna_gluteo")
    return { id: "R5", why: "4 días con énfasis en pierna y glúteo." };
  return {
    id: "R2",
    why: "4 días: upper/lower A/B, la base más versátil del método.",
  };
}

/**
 * Límites para lo que devuelve la IA. La base es el Método AMS (2 series,
 * 6–10 reps, 0–2 RIR, 3–5 / 2–3 min); el margen para sus variantes con
 * criterio sale de la Base científica (§4): hasta 4 series, aislados hasta
 * 15 reps, descansos desde 90 s. 5–8 ejercicios por sesión.
 */
export const METHOD_LIMITS = {
  sets: { min: 1, max: 4 },
  repsMin: { min: 5, max: 12 },
  repsMax: { max: 15 },
  rir: { min: 0, max: 2 },
  restSeconds: { min: 90, max: 300 },
  exercisesPerDay: 8,
} as const;

export type GenerationCandidate = {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string | null;
  difficulty: string | null;
  /** Función según el Método AMS; null sin clasificar. */
  dsfFunction?: string | null;
  dsfSecondary?: string[];
  dsfProfile?: string | null;
};

/** El catálogo que se ofrece: lo que permite el equipo y el nivel. */
export function pickCandidates(
  catalog: readonly GenerationCandidate[],
  q: Pick<Questionnaire, "equipment" | "level">,
  perMuscle = 12,
): GenerationCandidate[] {
  const permitidos = new Set<string>(
    q.equipment.flatMap(
      (id) => EQUIPOS.find((e) => e.id === id)?.catalogo ?? [],
    ),
  );
  const sirve = (c: GenerationCandidate) =>
    (c.equipment === null ||
      c.equipment === "peso corporal" ||
      permitidos.has(c.equipment)) &&
    !(q.level === "principiante" && c.difficulty === "avanzado") &&
    // Estiramientos, cardio o saltos no van en una rutina de pesas.
    c.dsfFunction !== "no_fuerza";

  /* El cupo de cada músculo se reparte entre sus funciones del método
     (press, aperturas, inclinado…) por turnos: antes se llenaba en orden
     alfabético y en pecho las «Aperturas» dejaban fuera a todos los press. */
  const porMusculo = new Map<string, Map<string, GenerationCandidate[]>>();
  for (const c of catalog) {
    if (!sirve(c)) continue;
    const funciones = porMusculo.get(c.primaryMuscle) ?? new Map();
    const lista = funciones.get(c.dsfFunction ?? "") ?? [];
    lista.push(c);
    funciones.set(c.dsfFunction ?? "", lista);
    porMusculo.set(c.primaryMuscle, funciones);
  }
  return [...porMusculo.values()].flatMap((funciones) => {
    const colas = [...funciones.values()];
    const elegidos: GenerationCandidate[] = [];
    for (let i = 0; elegidos.length < perMuscle; i++) {
      const ronda = colas.flatMap((cola) => cola[i] ?? []);
      if (!ronda.length) break;
      elegidos.push(...ronda.slice(0, perMuscle - elegidos.length));
    }
    return elegidos;
  });
}

/** Lo que devuelve la IA, con referencias cortas («e12») a los candidatos. */
export const generatedRoutineSchema = z.object({
  name: z.string().describe("Nombre corto de la rutina, en español"),
  notes: z
    .string()
    .describe("Dos o tres líneas: cómo progresar y cómo calentar"),
  days: z.array(
    z.object({
      focus: z.string().describe("Enfoque del día: «Espalda y bíceps»"),
      exercises: z.array(
        z.object({
          ref: z.string(),
          sets: z.number(),
          repsMin: z.number(),
          repsMax: z.number(),
          rir: z.number(),
          restSeconds: z.number(),
          notes: z.string().nullable(),
        }),
      ),
    }),
  ),
});

export type GeneratedRoutine = z.infer<typeof generatedRoutineSchema>;

export type ValidatedRoutine = {
  name: string;
  notes: string;
  days: {
    focus: string;
    exercises: {
      exerciseId: string;
      sets: number;
      repsMin: number;
      repsMax: number;
      rir: number;
      restSeconds: number;
      notes: string | null;
    }[];
  }[];
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(n)));

/**
 * Deja sólo lo que se puede guardar: referencias que existen, sin repetir un
 * ejercicio en el mismo día, y números dentro de rangos razonables. Devuelve
 * null si no queda una rutina con el número de días pedido.
 */
export function validateGenerated(
  raw: GeneratedRoutine,
  refs: ReadonlyMap<string, string>,
  daysPerWeek: number,
): ValidatedRoutine | null {
  const days = raw.days
    .map((day) => {
      const vistos = new Set<string>();
      const exercises = day.exercises.flatMap((e) => {
        const id = refs.get(e.ref.trim());
        if (!id || vistos.has(id)) return [];
        vistos.add(id);
        const L = METHOD_LIMITS;
        const repsMin = clamp(e.repsMin, L.repsMin.min, L.repsMin.max);
        return [
          {
            exerciseId: id,
            sets: clamp(e.sets, L.sets.min, L.sets.max),
            repsMin,
            repsMax: Math.max(
              repsMin,
              clamp(e.repsMax, repsMin, L.repsMax.max),
            ),
            rir: Math.min(
              L.rir.max,
              Math.max(L.rir.min, Math.round(e.rir * 2) / 2),
            ),
            restSeconds: clamp(
              e.restSeconds,
              L.restSeconds.min,
              L.restSeconds.max,
            ),
            // Las referencias («e127») son de la lista, no para el usuario.
            notes:
              e.notes
                ?.replace(/\s*\(?\be\d+\b\)?/g, "")
                .trim()
                .slice(0, 300) || null,
          },
        ];
      });
      return {
        focus: day.focus.trim().slice(0, 80) || "Entrenamiento",
        exercises: exercises.slice(0, METHOD_LIMITS.exercisesPerDay),
      };
    })
    .filter((day) => day.exercises.length >= 3);

  if (days.length !== daysPerWeek) return null;
  return {
    name: raw.name.trim().slice(0, 80) || "Rutina generada",
    notes: raw.notes.trim().slice(0, 1000),
    days,
  };
}
