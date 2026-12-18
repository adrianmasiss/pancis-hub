/**
 * Los «huecos» del motor de rutina (especificación §5.3): cada acción que la
 * semana tiene que cubrir, con las familias de `exercise_catalog.family_v2`
 * que la cumplen. Lo usan el motor (`routine-engine.ts`) para llenar los
 * huecos y el validador (`routine.ts`) para la cobertura y la alta carga.
 *
 * Son definiciones (qué familia hace qué), no números: los números viven en
 * `reglas.json`. Las familias fuera de estas listas (press tras nuca, remo al
 * mentón, fondos, peso muerto convencional, cargadas…) no se eligen para un
 * hueco de volumen por defecto.
 */

/** Grupos de volumen de `muscle_groups_v2` (catalogo_musculos.csv). */
export const VOLUME_GROUPS = [
  "pecho",
  "espalda",
  "hombros",
  "biceps",
  "triceps",
  "cuadriceps",
  "isquios",
  "gluteos",
  "pantorrilla",
  "abdomen",
  "aductores",
  "antebrazo",
  "lumbar",
  "trapecio",
] as const;
export type VolumeGroup = (typeof VOLUME_GROUPS)[number];

/**
 * Grupos con objetivo de series semanales (tabla de la §5.2). Pantorrilla y
 * abdomen se cubren (§5.3) y se entrenan 2 veces, pero sin objetivo de
 * series: así lo hacen las plantillas del coach (2 series por ejercicio).
 */
export const TARGET_GROUPS = [
  "pecho",
  "espalda",
  "hombros",
  "biceps",
  "triceps",
  "cuadriceps",
  "isquios",
  "gluteos",
] as const satisfies readonly VolumeGroup[];

/** Grupos que pueden tener «alta carga» en un día (§5.1, RUT-CARGA-01). */
export const HIGH_LOAD_GROUPS = new Set<string>([
  "pecho",
  "espalda",
  "hombros",
  "cuadriceps",
  "isquios",
  "gluteos",
]);

export const GROUP_LABEL: Record<VolumeGroup, string> = {
  pecho: "pecho",
  espalda: "espalda",
  hombros: "hombros",
  biceps: "bíceps",
  triceps: "tríceps",
  cuadriceps: "cuádriceps",
  isquios: "isquios",
  gluteos: "glúteo",
  pantorrilla: "pantorrilla",
  abdomen: "abdomen",
  aductores: "aductores",
  antebrazo: "antebrazo",
  lumbar: "espalda baja",
  trapecio: "trapecio",
};

/** Tipo de sesión: dónde puede ir una acción extra. */
export type DayType = "full" | "upper" | "lower" | "push" | "pull" | "enfasis";

const ALL_DAYS: DayType[] = [
  "full",
  "upper",
  "lower",
  "push",
  "pull",
  "enfasis",
];
const UPPER_PUSH: DayType[] = ["full", "upper", "push", "enfasis"];
const UPPER_PULL: DayType[] = ["full", "upper", "pull", "enfasis"];
const LOWER: DayType[] = ["full", "lower", "enfasis"];

export type RoutineAction = {
  id: string;
  /** Como lo nombra la lista de cobertura (§5.3). */
  label: string;
  /** El grupo que el hueco trabaja de forma directa. */
  group: VolumeGroup;
  families: readonly string[];
  /** Hueco de compuesto: va primero y puede dar alta carga. */
  compound: boolean;
  /** Para los huecos de aislado, solo ejercicios aislados o isométricos. */
  isolationOnly?: boolean;
  /** En qué sesiones se puede sumar como hueco extra. */
  days: readonly DayType[];
  /**
   * Orden para quitar huecos cuando la sesión no cabe: 3 se quita primero,
   * 1 nunca (los compuestos y lo prioritario).
   */
  tier: 1 | 2 | 3;
  /** Se exige en la cobertura de la semana (§5.3). */
  coverage: "siempre" | "prioridad_pierna" | "no";
  /** Roles de `ai_role` aceptados (§5.4). */
  roles?: readonly string[];
};

export const ROUTINE_ACTIONS = [
  {
    id: "empuje_horizontal",
    label: "empuje horizontal",
    group: "pecho",
    families: [
      "press_plano",
      "flexion",
      "flexion_inclinada",
      "press_declinado",
    ],
    compound: true,
    days: UPPER_PUSH,
    tier: 1,
    coverage: "siempre",
  },
  {
    id: "empuje_inclinado",
    label: "empuje inclinado",
    group: "pecho",
    families: ["press_inclinado", "flexion_pies_elevados"],
    compound: true,
    days: UPPER_PUSH,
    tier: 1,
    coverage: "siempre",
  },
  {
    id: "aperturas",
    label: "aperturas de pecho",
    group: "pecho",
    families: [
      "aperturas",
      "aperturas_inclinadas",
      "aperturas_polea",
      "pec_deck",
    ],
    compound: false,
    isolationOnly: true,
    days: UPPER_PUSH,
    tier: 3,
    coverage: "no",
  },
  {
    id: "empuje_vertical",
    label: "empuje vertical",
    group: "hombros",
    families: ["press_vertical"],
    compound: true,
    days: UPPER_PUSH,
    tier: 1,
    coverage: "siempre",
  },
  {
    id: "traccion_vertical",
    label: "jalón vertical",
    group: "espalda",
    families: ["jalon", "dominada", "dominada_asistida"],
    compound: true,
    days: UPPER_PULL,
    tier: 1,
    coverage: "siempre",
  },
  {
    id: "remo",
    label: "remo",
    group: "espalda",
    families: [
      "remo_apoyado",
      "remo_libre_inclinado",
      "remo_invertido",
      "remo_alto",
    ],
    compound: true,
    days: UPPER_PULL,
    tier: 1,
    coverage: "siempre",
  },
  {
    id: "pullover",
    label: "pullover",
    group: "espalda",
    families: ["pullover", "pullover_brazos_rectos"],
    compound: false,
    isolationOnly: true,
    days: UPPER_PULL,
    tier: 3,
    coverage: "no",
  },
  {
    id: "deltoide_medio",
    label: "deltoide medio",
    group: "hombros",
    families: ["elevacion_lateral", "elevacion_lateral_polea"],
    compound: false,
    isolationOnly: true,
    days: ALL_DAYS,
    tier: 2,
    coverage: "siempre",
  },
  {
    id: "deltoide_posterior",
    label: "deltoide posterior",
    group: "hombros",
    families: ["deltoide_posterior", "face_pull"],
    compound: false,
    isolationOnly: true,
    days: ALL_DAYS,
    tier: 3,
    coverage: "siempre",
  },
  {
    id: "curl",
    label: "curl de bíceps",
    group: "biceps",
    families: [
      "curl_biceps",
      "curl_estirado",
      "curl_predicador",
      "curl_acortado",
    ],
    compound: false,
    isolationOnly: true,
    days: ALL_DAYS,
    tier: 2,
    coverage: "siempre",
  },
  {
    id: "martillo",
    label: "curl martillo",
    group: "biceps",
    families: ["curl_martillo", "curl_zottman"],
    compound: false,
    isolationOnly: true,
    days: ALL_DAYS,
    tier: 3,
    coverage: "siempre",
  },
  {
    id: "extension_codo",
    label: "extensión de codo",
    group: "triceps",
    families: [
      "triceps_overhead",
      "triceps_acostado",
      "triceps_pushdown",
      "triceps_patada",
    ],
    compound: false,
    isolationOnly: true,
    days: ALL_DAYS,
    tier: 2,
    coverage: "siempre",
  },
  {
    id: "sentadilla",
    label: "sentadilla o prensa",
    group: "cuadriceps",
    families: [
      "sentadilla",
      "sentadilla_maquina",
      "prensa",
      "sentadilla_goblet",
      "sentadilla_frontal",
      "sentadilla_unilateral",
    ],
    compound: true,
    days: LOWER,
    tier: 1,
    coverage: "siempre",
  },
  {
    id: "zancada",
    label: "zancada",
    group: "cuadriceps",
    families: ["zancada", "sentadilla_bulgara", "step_up"],
    compound: true,
    days: LOWER,
    tier: 2,
    coverage: "no",
  },
  {
    id: "extension_rodilla",
    label: "extensión de rodilla",
    group: "cuadriceps",
    families: ["extension_cuadriceps", "sissy_squat"],
    compound: false,
    days: LOWER,
    tier: 2,
    coverage: "siempre",
  },
  {
    id: "flexion_rodilla",
    label: "flexión de rodilla",
    group: "isquios",
    families: [
      "curl_femoral_sentado",
      "curl_femoral_acostado",
      "curl_femoral_libre",
      "curl_nordico",
    ],
    compound: false,
    days: LOWER,
    tier: 2,
    coverage: "siempre",
  },
  {
    id: "bisagra",
    label: "bisagra de cadera",
    group: "isquios",
    families: ["peso_muerto_rumano", "peso_muerto_unilateral", "buenos_dias"],
    compound: true,
    days: LOWER,
    tier: 1,
    coverage: "siempre",
  },
  {
    id: "gluteo",
    label: "extensión de cadera (glúteo)",
    group: "gluteos",
    families: [
      "hip_thrust",
      "puente_gluteo",
      "patada_gluteo",
      "hiperextension_inversa",
    ],
    compound: true,
    days: LOWER,
    tier: 2,
    coverage: "no",
  },
  {
    id: "abduccion_cadera",
    label: "glúteo medio",
    group: "gluteos",
    families: ["abduccion_cadera"],
    compound: false,
    days: LOWER,
    tier: 3,
    coverage: "prioridad_pierna",
  },
  {
    id: "aduccion_cadera",
    label: "aductores",
    group: "aductores",
    families: ["aduccion_cadera"],
    compound: false,
    days: LOWER,
    tier: 3,
    coverage: "prioridad_pierna",
  },
  {
    id: "pantorrilla",
    label: "pantorrilla",
    group: "pantorrilla",
    families: ["gemelo_pie", "gemelo_sentado"],
    compound: false,
    days: ALL_DAYS,
    tier: 3,
    coverage: "siempre",
  },
  {
    id: "abdomen",
    label: "abdomen",
    group: "abdomen",
    families: [
      "crunch_carga",
      "rueda_abdominal",
      "elevacion_piernas",
      "crunch",
      "crunch_inverso",
      "sit_up",
      "crunch_oblicuo",
      "plancha",
      "plancha_lateral",
    ],
    compound: false,
    days: ALL_DAYS,
    tier: 3,
    coverage: "siempre",
    // §5.4: `complementario` es el rol del core.
    roles: ["principal", "alternativa", "complementario"],
  },
] as const satisfies readonly RoutineAction[];

export type ActionId = (typeof ROUTINE_ACTIONS)[number]["id"];

export const ACTION: Record<ActionId, RoutineAction> = Object.fromEntries(
  ROUTINE_ACTIONS.map((a) => [a.id, a as RoutineAction]),
) as unknown as Record<ActionId, RoutineAction>;

const BY_FAMILY = new Map<string, RoutineAction>(
  ROUTINE_ACTIONS.flatMap((a) => a.families.map((f) => [f, a] as const)),
);

/** La acción de la §5.3 que cumple una familia, o null. */
export function actionOfFamily(
  family: string | null | undefined,
): RoutineAction | null {
  return family ? (BY_FAMILY.get(family) ?? null) : null;
}

/** Huecos extra por grupo, en orden de preferencia (§5.2: más frecuencia). */
export const EXTRA_ACTIONS: Partial<Record<VolumeGroup, ActionId[]>> = {
  pecho: ["aperturas", "empuje_inclinado", "empuje_horizontal"],
  espalda: ["remo", "traccion_vertical", "pullover"],
  hombros: ["deltoide_medio", "deltoide_posterior", "empuje_vertical"],
  biceps: ["curl", "martillo"],
  triceps: ["extension_codo"],
  cuadriceps: ["extension_rodilla", "sentadilla", "zancada"],
  isquios: ["flexion_rodilla", "bisagra"],
  gluteos: ["gluteo", "abduccion_cadera", "zancada"],
  pantorrilla: ["pantorrilla"],
  abdomen: ["abdomen"],
  aductores: ["aduccion_cadera"],
};

/** Prioridades del perfil (pregunta 14) → grupos de volumen. */
export const PRIORITY_TO_GROUPS: Record<string, VolumeGroup[]> = {
  pecho: ["pecho"],
  espalda: ["espalda"],
  hombros: ["hombros"],
  brazos: ["biceps", "triceps"],
  gluteo: ["gluteos"],
  pierna: ["cuadriceps", "isquios"],
  abdomen: ["abdomen"],
};

/** Los grupos que se eligen al cambiar de músculo o armar una rutina (§5.2–5.3). */
export const PICKABLE_GROUPS = [
  "pecho",
  "espalda",
  "hombros",
  "biceps",
  "triceps",
  "cuadriceps",
  "isquios",
  "gluteos",
  "pantorrilla",
  "abdomen",
  "aductores",
] as const satisfies readonly VolumeGroup[];
