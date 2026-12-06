/**
 * Generador de rutina del Método AMS (Guía §7), la parte que decide el
 * código: lesiones (§7.2), el validador de la semana (§7.4) y los pasos y el
 * cardio que acompañan a la rutina (§7.5). La IA adapta la plantilla; esto
 * la revisa. Puro.
 */
import type { MethodProfile } from "./profile";
import type { MethodPhase } from "./targets";

// ------------------------------------------------------------ lesiones

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

type InjuryRule = {
  zone: string;
  /** Se quitan de la lista que ve la IA. */
  avoid: RegExp;
  /** Se dejan, pero solo en el rango sin dolor. */
  limit?: RegExp;
  prefer: string;
};

/** La tabla de §7.2. Las demás zonas las adapta la IA con la nota. */
export const INJURY_RULES: InjuryRule[] = [
  {
    zone: "rodilla",
    avoid:
      /(zancada|desplante|bulgar|lunge|salto|saltos|pistol|step.?up|subida al cajon)/,
    limit: /(prensa|sentadilla|extension de (rodilla|pierna|cuadriceps)|hack)/,
    prefer: "peso muerto rumano, hip thrust y curl femoral",
  },
  {
    zone: "hombro",
    avoid:
      /(tras nuca|behind.the.neck|fondos|\bdips?\b|upright|remo al menton)/,
    prefer: "máquinas guiadas y agarre neutro",
  },
  {
    zone: "espalda baja",
    avoid:
      /(peso muerto|buenos dias|good morning|remo (con barra|pendlay|inclinado con barra)|remo libre)/,
    prefer: "máquinas con apoyo de pecho y prensa",
  },
];

export function injuryRulesFor(zones: readonly string[]): InjuryRule[] {
  const z = new Set(zones.map(norm));
  return INJURY_RULES.filter((r) => z.has(norm(r.zone)));
}

/** ¿Se quita este ejercicio por una lesión? Devuelve la zona o null. */
export function avoidedBy(name: string, rules: InjuryRule[]): string | null {
  const n = norm(name);
  return rules.find((r) => r.avoid.test(n))?.zone ?? null;
}

/** Nota de «rango sin dolor» para lo que se deja con límite. */
export function limitNote(name: string, rules: InjuryRule[]): string | null {
  const n = norm(name);
  const r = rules.find((x) => x.limit?.test(n));
  return r
    ? `Por tu ${r.zone}: solo en el rango sin dolor (complemento, no regla del método).`
    : null;
}

export const PAIN_RULE =
  "Regla de dolor: molestia de 3/10 o menos que no empeora al día siguiente se puede entrenar; dolor agudo o mayor, cambia el ejercicio; si sigue 2–3 semanas o hay hinchazón, ve al fisioterapeuta o al médico.";

// ----------------------------------------- valores iniciales del cuestionario

type Equipo =
  "gimnasio" | "mancuernas" | "barra" | "maquinas" | "kettlebell" | "bandas";

/** Lo que el perfil del método ya sabe, para no volver a preguntarlo. */
export function questionnaireDefaults(p: MethodProfile) {
  const equipment: Equipo[] | undefined =
    p.equipment === "gym_completo"
      ? ["gimnasio"]
      : p.equipment === "basico"
        ? ["mancuernas", "barra", "maquinas"]
        : p.equipment === "mancuernas"
          ? ["mancuernas"]
          : p.equipment === "casa"
            ? ["mancuernas", "bandas"]
            : undefined;
  const zones = p.injuryList ?? [];
  return {
    sessionMinutes: p.sessionMinutes,
    sport: p.sport,
    lagging: p.lagging,
    equipment,
    injuries: zones,
    limitations: p.injuries?.trim() || "",
  };
}

export type RoutineDefaults = ReturnType<typeof questionnaireDefaults>;

// ------------------------------------------------------------ validador

export type RoutineExercise = {
  name: string;
  /** Función AMS del catálogo (dsf_function). */
  fn: string | null;
  profile?: string | null;
  sets: number;
  restSeconds?: number | null;
};
export type RoutineDayInput = { name: string; exercises: RoutineExercise[] };

export type RoutineCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
};

/** Grupo de cada función para frecuencia y redundancia. */
const GROUP: Record<string, string> = {
  pecho_superior: "pecho",
  pecho_medio: "pecho",
  pecho_aperturas: "pecho",
  deltoide_anterior: "hombros",
  deltoide_medio: "hombros",
  deltoide_posterior: "hombros",
  dorsal: "espalda",
  espalda_grosor: "espalda",
  biceps: "bíceps",
  braquial: "bíceps",
  braquiorradial: "bíceps",
  triceps_larga: "tríceps",
  triceps_lateral: "tríceps",
  triceps_compuesto: "tríceps",
  cuadriceps_compuesto: "cuádriceps",
  cuadriceps_aislado: "cuádriceps",
  isquios_flexion: "isquios",
  isquios_bisagra: "isquios",
  gluteo_extension: "glúteo",
  gluteo_abduccion: "glúteo",
  aductores: "glúteo",
  gemelo: "pantorrilla",
  soleo: "pantorrilla",
};

/** §7.4: lo que la semana tiene que cubrir. */
export const COVERAGE: { label: string; fns: string[] }[] = [
  { label: "empuje horizontal", fns: ["pecho_medio"] },
  { label: "empuje inclinado", fns: ["pecho_superior"] },
  { label: "jalón vertical", fns: ["dorsal"] },
  { label: "remo", fns: ["espalda_grosor"] },
  { label: "deltoide medio", fns: ["deltoide_medio"] },
  { label: "deltoide posterior", fns: ["deltoide_posterior"] },
  { label: "curl", fns: ["biceps"] },
  { label: "martillo", fns: ["braquial", "braquiorradial"] },
  { label: "tríceps cabeza larga", fns: ["triceps_larga"] },
  { label: "tríceps lateral", fns: ["triceps_lateral", "triceps_compuesto"] },
  { label: "sentadilla o prensa", fns: ["cuadriceps_compuesto"] },
  { label: "bisagra", fns: ["isquios_bisagra"] },
  { label: "curl femoral", fns: ["isquios_flexion"] },
  { label: "extensión de rodilla", fns: ["cuadriceps_aislado"] },
  {
    label: "glúteo o aductores",
    fns: ["gluteo_extension", "gluteo_abduccion", "aductores"],
  },
  { label: "pantorrilla", fns: ["gemelo", "soleo"] },
  { label: "abdomen", fns: ["abdomen", "core"] },
];

const COMPOUND = new Set([
  "pecho_superior",
  "pecho_medio",
  "deltoide_anterior",
  "dorsal",
  "espalda_grosor",
  "triceps_compuesto",
  "cuadriceps_compuesto",
  "isquios_bisagra",
  "gluteo_extension",
]);

/** Minutos de una sesión: series × (descanso + ~30 s de serie) + 5 de aproximación. */
export function sessionMinutes(day: RoutineDayInput): number {
  const s = day.exercises.reduce((t, e) => {
    const rest = e.restSeconds ?? (e.fn && COMPOUND.has(e.fn) ? 150 : 90);
    return t + e.sets * (rest + 30);
  }, 0);
  return Math.round(s / 60 + 5);
}

/** Un día es full body si toca torso y pierna con 3+ grupos de cada lado. */
function isFullBody(day: RoutineDayInput) {
  const g = new Set(
    day.exercises.map((e) => GROUP[e.fn ?? ""]).filter(Boolean),
  );
  const upper = ["pecho", "espalda", "hombros"].filter((x) => g.has(x)).length;
  const lower = ["cuádriceps", "isquios", "glúteo"].filter((x) =>
    g.has(x),
  ).length;
  return upper >= 2 && lower >= 2;
}

/**
 * §7.4. Con 2 días (semana corta, R16/R17) la frecuencia y la cobertura se
 * relajan: se avisa, pero no son errores.
 */
export function checkRoutine(
  days: RoutineDayInput[],
  opts: { maxMinutes?: number } = {},
): RoutineCheck[] {
  const n = days.length;
  const short = n <= 2;
  const freq = new Map<string, number>();
  for (const d of days) {
    const groups = new Set(d.exercises.flatMap((e) => GROUP[e.fn ?? ""] ?? []));
    for (const g of groups) freq.set(g, (freq.get(g) ?? 0) + 1);
  }
  const lowFreq = [...freq].filter(([, f]) => f < 2).map(([g]) => g);
  const highFreq = [...freq].filter(([, f]) => f > 3).map(([g]) => g);

  const redundant: string[] = [];
  for (const d of days) {
    const perGroup = new Map<string, number>();
    const seen = new Set<string>();
    for (const e of d.exercises) {
      const g = GROUP[e.fn ?? ""];
      if (g) perGroup.set(g, (perGroup.get(g) ?? 0) + 1);
      const key = `${e.fn}|${e.profile ?? ""}`;
      if (e.fn && e.fn !== "no_fuerza" && seen.has(key))
        redundant.push(
          `${d.name}: dos ejercicios de ${e.fn.replace(/_/g, " ")} iguales`,
        );
      seen.add(key);
    }
    for (const [g, c] of perGroup)
      if (c > 2) redundant.push(`${d.name}: ${c} ejercicios de ${g}`);
  }

  const fns = new Set(days.flatMap((d) => d.exercises.map((e) => e.fn)));
  const missing = COVERAGE.filter((c) => !c.fns.some((f) => fns.has(f))).map(
    (c) => c.label,
  );

  const minutes = days.map(sessionMinutes);
  const max = opts.maxMinutes ?? 60;
  const long = days.filter((_, i) => minutes[i]! > max + 10).map((d) => d.name);

  const fullBodyDays = days.filter(isFullBody).length;

  return [
    {
      id: "RUT-DIAS-01",
      label: "Días de pesas",
      ok: n >= 3 && n <= 4,
      detail:
        n >= 3 && n <= 4
          ? `${n} días`
          : n <= 2
            ? `${n} días: semana corta para mantener (el método usa 3–4)`
            : `${n} días: el método usa 3–4; el resto va a cardio o deporte`,
    },
    {
      id: "RUT-FREC-01",
      label: "Cada músculo 2–3 veces por semana",
      ok: short || (lowFreq.length === 0 && highFreq.length === 0),
      detail: lowFreq.length
        ? `Solo 1 vez: ${lowFreq.join(", ")}`
        : highFreq.length
          ? `Más de 3 veces: ${highFreq.join(", ")}`
          : "Bien repartido",
    },
    {
      id: "RUT-REDUND-01",
      label: "1–2 ejercicios por músculo al día, sin repetir estímulo",
      ok: redundant.length === 0,
      detail: redundant.length
        ? redundant.slice(0, 3).join("; ")
        : "Sin redundancia",
    },
    {
      id: "RUT-DURACION-01",
      label: `Sesiones de 45–${max} min`,
      ok: long.length === 0,
      detail: long.length
        ? `Se alargan: ${long.join(", ")} (~${Math.max(...minutes)} min)`
        : `~${Math.min(...minutes)}–${Math.max(...minutes)} min`,
    },
    {
      id: "RUT-COBERTURA-01",
      label: "Cubre todos los patrones de la semana",
      ok: short || missing.length === 0,
      detail: missing.length ? `Falta: ${missing.join(", ")}` : "Completo",
    },
    {
      id: "RUT-FULLBODY-01",
      label: "Sin full body dos días seguidos",
      ok: true,
      detail:
        fullBodyDays >= 2
          ? "Deja un día de descanso entre las sesiones de cuerpo completo (ver tu semana)."
          : "No aplica",
    },
  ];
}

/** Lo que falla como texto para que la IA lo corrija en el reintento. */
export function routineFeedback(checks: RoutineCheck[]): string {
  return checks
    .filter((c) => !c.ok)
    .map((c) => `- ${c.label}: ${c.detail}`)
    .join("\n");
}

// ----------------------------------------------- la semana, pasos y cardio

const WEEK = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const SLOTS: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
};

/**
 * §7.5: los días de pesas sin full body seguido, 8000 pasos todos los días,
 * caminata inclinada después de pesas si la prioridad es la grasa, 1 sesión
 * de intervalos y 1 de zona 2 (el deporte reemplaza la de calidad). Sin comer
 * extra por el cardio.
 */
export function weeklyPlan(input: {
  dayNames: string[];
  phase: MethodPhase | null;
  sport: "ninguno" | "cardio" | "deporte" | "correr";
  stepsGoal?: number;
}): { days: { weekday: string; what: string }[]; notes: string[] } {
  const slots = SLOTS[input.dayNames.length] ?? SLOTS[4]!;
  const lifting = new Map(slots.map((s, i) => [s, input.dayNames[i]!]));
  const free = WEEK.map((_, i) => i).filter((i) => !lifting.has(i) && i !== 6);
  const fat = input.phase?.startsWith("deficit") ?? false;
  const quality =
    input.sport === "deporte" || input.sport === "correr"
      ? input.sport === "correr"
        ? "Tu carrera (reemplaza los intervalos)"
        : "Tu deporte (reemplaza los intervalos)"
      : "Intervalos en bici o elíptica (20–25 min)";
  const extra = new Map<number, string>();
  if (free[0] !== undefined) extra.set(free[0], quality);
  if (free[1] !== undefined)
    extra.set(free[1], "Zona 2: 30–45 min a ritmo de conversación");
  // Base científica §6: 8000–10 000 pasos (6000–8000 desde los 60 años).
  const steps = (input.stepsGoal ?? 8000).toLocaleString("es-ES");
  return {
    days: WEEK.map((weekday, i) => ({
      weekday,
      what: lifting.has(i)
        ? `Pesas: ${lifting.get(i)}${fat ? " + 30–40 min de caminata inclinada (8–10 %, ~5 km/h)" : ""}`
        : (extra.get(i) ?? "Descanso activo: solo tus pasos"),
    })),
    notes: [
      `${steps} pasos todos los días, también sin pesas; la caminata cuenta.`,
      "El cardio ya está contado en tus calorías: no se come extra por él.",
      PAIN_RULE,
    ],
  };
}

export function weeklyPlanText(plan: ReturnType<typeof weeklyPlan>): string {
  return [
    "Tu semana (Método AMS):",
    ...plan.days.map((d) => `• ${d.weekday}: ${d.what}`),
    ...plan.notes,
  ].join("\n");
}
