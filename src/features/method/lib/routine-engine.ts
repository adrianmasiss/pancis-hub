/**
 * Motor de rutina del Método AMS (especificación §5 y §6.2), en código
 * determinista: split por perfil (5.1), volumen semanal por músculo (5.2),
 * plan de huecos (5.3), selección de ejercicios con la semilla del usuario
 * (5.4 y 6.2), prescripción en rangos (5.5) y reparto en la semana. La IA no
 * decide nada de esto: después solo redacta el «por qué» y puede cambiar un
 * ejercicio por otra opción igual de válida del mismo hueco (`options`).
 *
 * Todo número sale de `reglas.json`. Las escalas 1–10 del catálogo
 * (estabilidad, técnica) solo ordenan candidatos y nunca salen de aquí como
 * dato para el usuario (BIO-002, BIO-009). Puro: lo prueban
 * `routine-engine.test.ts` con el catálogo real de la migración v2.
 */
import reglas from "../reglas.json";
import type {
  Experience,
  Goal,
  InjuryZone,
  PriorityGroup,
  Weekday,
} from "./profile";
import type { MethodPhase } from "./targets";
import {
  expandInventory,
  hasBall,
  hasBench,
  needsUnlistedBall,
  needsUnlistedBench,
} from "./equipment";
import {
  ACTION,
  EXTRA_ACTIONS,
  GROUP_LABEL,
  HIGH_LOAD_GROUPS,
  PRIORITY_TO_GROUPS,
  ROUTINE_ACTIONS,
  TARGET_GROUPS,
  actionOfFamily,
  type ActionId,
  type DayType,
  type RoutineAction,
  type VolumeGroup,
} from "./routine-actions";
import {
  DEFAULT_WEEKDAYS,
  avoidedBy,
  consecutivePairs,
  injuryRulesFor,
  legBeforeSport,
} from "./routine";

const V = reglas.valores;
const SEL = V.seleccion_ejercicio;

// ───────────────────────────────────────────────────────────── tipos

/** Un ejercicio del catálogo con sus etiquetas v2 (§5.4). */
export type EngineExercise = {
  id: string;
  name: string;
  family: string;
  pattern: string | null;
  kind: string | null;
  primaryGroup: string | null;
  /** `muscle_groups_v2`: 1 directa, 0,5 indirecta, 0,25 no cuenta. */
  groups: Record<string, number>;
  equipment: string[];
  /** `joint_load_v2`: 0–3 por articulación. */
  jointLoad: Record<string, number>;
  profile: string | null;
  stability: number | null;
  technique: number | null;
  difficulty: string | null;
  role: string | null;
  flags: string[];
  confidence: string | null;
  needsReview: boolean;
  hasImage: boolean;
};

export type EngineInput = {
  /** `profiles.plan_seed` (§6.2): fija por usuario. */
  seed: number | string;
  daysPerWeek: number;
  sessionMinutes: number;
  experience: Experience;
  goal?: Goal;
  priorities: readonly PriorityGroup[];
  injuryZones: readonly InjuryZone[];
  /** Ids de `equipment_items` que tiene la persona (§3.4). */
  inventory: readonly string[];
  /** Ítems de máquina o polea: ahí se permite el fallo (§5.5). */
  machineItems: readonly string[];
  sleepHours?: number;
  stress?: "bajo" | "medio" | "alto";
  phase?: MethodPhase | null;
  aggressive?: boolean;
  /** Pregunta 10: qué días puede entrenar. */
  trainingDays?: readonly Weekday[];
  /** Pregunta 15: días del deporte (D-P9-06), sin pierna pesada el día antes. */
  sportDays?: readonly Weekday[];
  /** Pregunta 21 y §6.4, con sus palabras. */
  liked?: string;
  disliked?: string;
  feared?: string;
  trainingStyle?: "maquinas" | "libre" | "mixto";
};

export type Prescription = {
  sets: number;
  repsMin: number;
  repsMax: number;
  rirMin: number;
  rirMax: number;
  restMin: number;
  restMax: number;
  /** Fallo permitido: solo máquinas y aislados (§5.5). */
  failureOk: boolean;
};

export type EngineSlot = Prescription & {
  /** Clave estable del hueco («d2-remo-1»): la usa la IA para responder. */
  key: string;
  action: ActionId;
  exercise: EngineExercise;
  /** Opciones igual de válidas del mismo hueco (a menos del 10 %). */
  options: EngineExercise[];
  why: string;
  ruleIds: string[];
};

export type EngineDay = {
  name: string;
  type: DayType;
  /** 0 = lunes … 6 = domingo. */
  weekday: number;
  minutes: number;
  slots: EngineSlot[];
};

export type SplitId =
  "fb2" | "fb3" | "ulf3" | "ul4" | "fb5" | "ul_ppl5" | "ul_enfasis5";

export type EngineRoutine = {
  split: { id: SplitId; label: string; styleRef: string; why: string };
  days: EngineDay[];
  /** Series semanales por grupo (conteo fraccional) y su rango. */
  volume: Partial<
    Record<VolumeGroup, { sets: number; min: number | null; max: number }>
  >;
  /** Acciones de la §5.3 sin ningún ejercicio posible (equipo o lesión). */
  unavailable: string[];
  /** Grupos que no llegan a su objetivo porque no cabe en el tiempo (se avisa). */
  shortByTime: VolumeGroup[];
  warnings: string[];
  /** Notas de la prescripción para toda la rutina (RIR del principiante…). */
  notes: string[];
};

// ───────────────────────────────────────────────────────── utilidades

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** FNV-1a de 32 bits: estable entre plataformas y sin dependencias. */
export function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

const ZONE_JOINT: Partial<Record<InjuryZone, string>> = {
  hombro: "hombro",
  codo: "codo",
  muneca: "muneca",
  espalda_baja: "lumbar",
  rodilla: "rodilla",
  cadera: "cadera",
};
const ZONE_LABEL: Partial<Record<InjuryZone, string>> = {
  hombro: "hombro",
  codo: "codo",
  muneca: "muñeca",
  espalda_baja: "espalda baja",
  rodilla: "rodilla",
  cadera: "cadera",
};

/** Las articulaciones que cuida la persona (§5.4: `joint_load_v2`). */
export function injuredJoints(zones: readonly InjuryZone[]): string[] {
  return zones.flatMap((z) => ZONE_JOINT[z] ?? []);
}

const countsAt = V.volumen_fraccion_cuenta_min;

/** Series semanales que aporta un ejercicio a un grupo (§5.2). */
export function setsFor(
  groups: Record<string, number>,
  group: string,
  sets: number,
): number {
  const f = groups[group] ?? 0;
  return f >= countsAt ? f * sets : 0;
}

const isCompound = (e: Pick<EngineExercise, "kind">) => e.kind === "compuesto";

/**
 * Un hueco se trata como compuesto (reps, RIR, descanso y minutos) solo si
 * el hueco lo es y el ejercicio también: una rueda abdominal o un sissy
 * squat son «compuestos» en el catálogo, pero van en huecos de aislado.
 */
export const slotIsCompound = (
  action: Pick<RoutineAction, "compound">,
  e: Pick<EngineExercise, "kind">,
) => action.compound && isCompound(e);

/** Minutos de una serie con su descanso (§5.2). */
export function minutesPerSet(compound: boolean): number {
  return compound ? V.minutos_por_serie.compuesto : V.minutos_por_serie.aislado;
}

/** Equipo con el que se puede cargar peso (para no elegir peso corporal). */
const LOADABLE = new Set([
  "mancuernas",
  "barra_olimpica",
  "kettlebell",
  "polea_alta",
  "polea_baja",
]);

/** Familias de peso corporal que en un gimnasio progresan peor que su versión con carga. */
const BODYWEIGHT_FAMILIES = new Set([
  "flexion",
  "flexion_inclinada",
  "flexion_pies_elevados",
  "remo_invertido",
]);

// ────────────────────────────────────────────────── paso 1: el split (5.1)

type DayTemplate = { name: string; type: DayType; actions: ActionId[] };

const SPLIT_DAYS: Record<Exclude<SplitId, "ul_enfasis5">, DayTemplate[]> = {
  fb2: [
    {
      name: "Cuerpo completo A",
      type: "full",
      actions: [
        "sentadilla",
        "empuje_horizontal",
        "traccion_vertical",
        "flexion_rodilla",
        "deltoide_medio",
        "curl",
        "extension_codo",
        "abdomen",
      ],
    },
    {
      name: "Cuerpo completo B",
      type: "full",
      actions: [
        "bisagra",
        "empuje_inclinado",
        "remo",
        "extension_rodilla",
        "deltoide_posterior",
        "martillo",
        "extension_codo",
        "pantorrilla",
      ],
    },
  ],
  fb3: [
    {
      name: "Cuerpo completo A",
      type: "full",
      actions: [
        "sentadilla",
        "empuje_horizontal",
        "traccion_vertical",
        "flexion_rodilla",
        "deltoide_medio",
        "extension_codo",
        "pantorrilla",
      ],
    },
    {
      name: "Cuerpo completo B",
      type: "full",
      actions: [
        "bisagra",
        "empuje_inclinado",
        "remo",
        "extension_rodilla",
        "deltoide_posterior",
        "curl",
        "abdomen",
      ],
    },
    {
      name: "Cuerpo completo C",
      type: "full",
      actions: [
        "sentadilla",
        "empuje_vertical",
        "traccion_vertical",
        "gluteo",
        "martillo",
        "extension_codo",
        "pantorrilla",
        "abdomen",
      ],
    },
  ],
  ulf3: [
    {
      name: "Torso",
      type: "upper",
      actions: [
        "empuje_horizontal",
        "traccion_vertical",
        "empuje_vertical",
        "deltoide_medio",
        "curl",
        "extension_codo",
      ],
    },
    {
      name: "Pierna",
      type: "lower",
      actions: [
        "sentadilla",
        "bisagra",
        "extension_rodilla",
        "pantorrilla",
        "abdomen",
      ],
    },
    {
      name: "Cuerpo completo",
      type: "full",
      actions: [
        "empuje_inclinado",
        "remo",
        "zancada",
        "flexion_rodilla",
        "deltoide_posterior",
        "martillo",
        "extension_codo",
        "pantorrilla",
      ],
    },
  ],
  ul4: [
    {
      name: "Torso A",
      type: "upper",
      actions: [
        "empuje_horizontal",
        "traccion_vertical",
        "deltoide_medio",
        "curl",
        "extension_codo",
      ],
    },
    {
      name: "Pierna A",
      type: "lower",
      actions: [
        "sentadilla",
        "flexion_rodilla",
        "gluteo",
        "pantorrilla",
        "abdomen",
      ],
    },
    {
      name: "Torso B",
      type: "upper",
      actions: [
        "empuje_inclinado",
        "remo",
        "empuje_vertical",
        "deltoide_posterior",
        "martillo",
        "extension_codo",
      ],
    },
    {
      name: "Pierna B",
      type: "lower",
      actions: [
        "bisagra",
        "extension_rodilla",
        "zancada",
        "pantorrilla",
        "abdomen",
      ],
    },
  ],
  // 5 días, sesiones cortas: cada día dos compuestos de grupos distintos a
  // los del día anterior, para que no haya alta carga dos días seguidos.
  fb5: [
    {
      name: "Cuerpo completo 1",
      type: "full",
      actions: [
        "sentadilla",
        "empuje_horizontal",
        "curl",
        "deltoide_medio",
        "pantorrilla",
      ],
    },
    {
      name: "Cuerpo completo 2",
      type: "full",
      actions: [
        "bisagra",
        "traccion_vertical",
        "extension_codo",
        "deltoide_posterior",
        "abdomen",
      ],
    },
    {
      name: "Cuerpo completo 3",
      type: "full",
      actions: [
        "empuje_vertical",
        "zancada",
        "flexion_rodilla",
        "martillo",
        "pantorrilla",
      ],
    },
    {
      name: "Cuerpo completo 4",
      type: "full",
      actions: ["empuje_inclinado", "gluteo", "extension_codo", "abdomen"],
    },
    {
      name: "Cuerpo completo 5",
      type: "full",
      actions: ["remo", "extension_rodilla", "flexion_rodilla", "curl"],
    },
  ],
  ul_ppl5: [
    {
      name: "Torso",
      type: "upper",
      actions: [
        "empuje_horizontal",
        "traccion_vertical",
        "deltoide_medio",
        "curl",
        "extension_codo",
      ],
    },
    {
      name: "Pierna A",
      type: "lower",
      actions: [
        "sentadilla",
        "flexion_rodilla",
        "gluteo",
        "pantorrilla",
        "abdomen",
      ],
    },
    {
      name: "Empuje",
      type: "push",
      actions: [
        "empuje_inclinado",
        "empuje_vertical",
        "aperturas",
        "deltoide_medio",
        "extension_codo",
      ],
    },
    {
      name: "Jalón",
      type: "pull",
      actions: [
        "remo",
        "traccion_vertical",
        "deltoide_posterior",
        "martillo",
        "curl",
      ],
    },
    {
      name: "Pierna B",
      type: "lower",
      actions: [
        "bisagra",
        "extension_rodilla",
        "zancada",
        "pantorrilla",
        "abdomen",
      ],
    },
  ],
};

const SPLIT_LABEL: Record<SplitId, string> = {
  fb2: "Cuerpo completo A/B (2 días)",
  fb3: "Cuerpo completo A/B/C (3 días)",
  ulf3: "Torso / Pierna / Cuerpo completo (3 días)",
  ul4: "Torso / Pierna A y B (4 días)",
  fb5: "Cuerpo completo × 5 con sesiones cortas",
  ul_ppl5: "Torso / Pierna + Empuje / Jalón / Pierna (5 días)",
  ul_enfasis5: "Torso / Pierna × 2 + día de énfasis (5 días)",
};

const TORSO_PRIORITIES = new Set<PriorityGroup>([
  "pecho",
  "espalda",
  "hombros",
  "brazos",
]);

const MONTHS_5_DAYS = V.dias_5_requiere_meses_experiencia;
const MAX_DAYS = V.dias_pesas_rango[1]!;
const isBeginner = (e: Experience) => e === "menos_6_meses";
const lowRecovery = (i: Pick<EngineInput, "sleepHours" | "stress">) =>
  (i.sleepHours !== undefined && i.sleepHours < V.sueno_bajo_h) ||
  i.stress === "alto";

/** Días de pesas dentro de `dias_pesas_rango`. */
export function clampDays(n: number): number {
  const [min, max] = V.dias_pesas_rango as [number, number];
  return Math.min(max, Math.max(min, Math.round(n)));
}

/**
 * ¿Se le sugiere bajar de 5 a 4 días (o a 3–4 si es principiante)? Lo usan
 * el cuestionario (antes de confirmar) y el motor (en las notas). §5.1.
 */
export function fiveDaySuggestion(
  i: Pick<EngineInput, "experience" | "sleepHours" | "stress" | "aggressive">,
): string | null {
  if (isBeginner(i.experience))
    return `Los ${MAX_DAYS} días piden ${MONTHS_5_DAYS}+ meses de experiencia constante: te recomendamos ${MAX_DAYS - 2} o ${MAX_DAYS - 1}. Si prefieres ${MAX_DAYS}, armamos cuerpo completo con poco volumen por sesión.`;
  const reasons = [
    i.sleepHours !== undefined && i.sleepHours < V.sueno_bajo_h
      ? `duermes menos de ${V.sueno_bajo_h} h`
      : null,
    i.stress === "alto" ? "tu estrés está alto" : null,
    i.aggressive ? "estás en déficit agresivo" : null,
  ].filter(Boolean);
  return reasons.length
    ? `Como ${reasons.join(" y ")}, te sugerimos ${MAX_DAYS - 1} días: recuperas mejor. Si prefieres ${MAX_DAYS}, se respetan con volumen conservador.`
    : null;
}

function chooseSplit(
  input: EngineInput,
  n: number,
): { id: SplitId; styleRef: string; why: string; warnings: string[] } {
  const short = input.sessionMinutes <= V.sesion_corta_min;
  const noMachines = !input.inventory.some((id) =>
    input.machineItems.includes(id),
  );
  const p = new Set(input.priorities);
  if (n === 2)
    return {
      id: "fb2",
      styleRef: "R16",
      why: "Con 2 días, cuerpo completo: así cada músculo se entrena 2 veces.",
      warnings: [],
    };
  if (n === 3) {
    if (
      !isBeginner(input.experience) &&
      [...p].some((x) => TORSO_PRIORITIES.has(x))
    )
      return {
        id: "ulf3",
        styleRef: "Upper/Lower/Full body",
        why: "3 días con prioridad de torso: un día de torso, uno de pierna y uno completo.",
        warnings: [],
      };
    return {
      id: "fb3",
      styleRef: isBeginner(input.experience)
        ? "R9"
        : short
          ? "R7"
          : noMachines
            ? "R15"
            : "R1",
      why: isBeginner(input.experience)
        ? "Primeros meses: cuerpo completo 3 días para aprender los básicos y repetirlos seguido."
        : `3 días: cuerpo completo, cada músculo ${V.frecuencia_min_por_musculo}–${V.frecuencia_max_por_musculo} veces por semana.`,
      warnings: [],
    };
  }
  if (n === 4) {
    const ref = p.has("brazos")
      ? "R3"
      : p.has("espalda") || p.has("hombros")
        ? "R4"
        : p.has("gluteo") || p.has("pierna")
          ? "R5"
          : "R2";
    return {
      id: "ul4",
      styleRef: ref,
      why:
        ref === "R2"
          ? "4 días: torso y pierna A/B, la base más versátil del método."
          : "4 días: torso y pierna A/B, con más series y días para tus prioridades.",
      warnings: [],
    };
  }
  const warnings: string[] = [];
  const suggestion = fiveDaySuggestion(input);
  if (suggestion) warnings.push(suggestion);
  if (isBeginner(input.experience) || short)
    return {
      id: "fb5",
      styleRef: "Full body × 5",
      why: short
        ? "5 días con sesiones cortas: cuerpo completo cada día, con poco volumen por sesión."
        : "5 días siendo principiante: cuerpo completo con poco volumen por sesión.",
      warnings,
    };
  if (p.size)
    return {
      id: "ul_enfasis5",
      styleRef: "UL/UL + énfasis",
      why: "5 días con prioridades: torso y pierna dos veces y un día de énfasis.",
      warnings,
    };
  return {
    id: "ul_ppl5",
    styleRef: "UL + PPL",
    why: "5 días: torso y pierna más empuje, jalón y pierna. El volumen semanal es el mismo que con 4 días, repartido en sesiones más cortas.",
    warnings,
  };
}

function priorityGroups(priorities: readonly PriorityGroup[]): VolumeGroup[] {
  return [...new Set(priorities.flatMap((x) => PRIORITY_TO_GROUPS[x] ?? []))];
}

/** El día de énfasis (UL/UL + énfasis): los huecos extra de las prioridades. */
function emphasisDay(
  priorities: readonly PriorityGroup[],
  isolated = false,
): DayTemplate {
  const groups = priorityGroups(priorities);
  const actions = [
    ...new Set(
      groups.flatMap((g) =>
        (EXTRA_ACTIONS[g] ?? [])
          .filter((id) => !isolated || !ACTION[id].compound)
          .slice(0, 2),
      ),
    ),
  ].slice(0, 6);
  return {
    name: `Énfasis: ${priorities.map((x) => x).join(" y ")}`,
    type: "enfasis",
    actions,
  };
}

function splitDays(
  id: SplitId,
  input: EngineInput,
  emphasisIsolated = false,
): DayTemplate[] {
  if (id === "ul_enfasis5") {
    const ul = SPLIT_DAYS.ul4;
    return [
      ul[0]!,
      ul[1]!,
      ul[2]!,
      ul[3]!,
      emphasisDay(input.priorities, emphasisIsolated),
    ];
  }
  return SPLIT_DAYS[id];
}

// ───────────────────────────────────────── paso 2: volumen semanal (5.2)

export type VolumeTarget = { target: number; max: number; priority: boolean };

/**
 * Objetivo de series semanales por grupo: la parte baja del rango de la
 * experiencia (+ la parte baja del extra en las prioridades), −20 % con
 * sueño corto o estrés alto, al menos 10 en los grupos grandes en déficit y
 * al menos 6 en los no prioritarios. Tope: el alto del rango (con su extra)
 * y nunca más de `series_semanales_max_prudente`.
 */
export function volumeTargets(
  input: Pick<
    EngineInput,
    "experience" | "priorities" | "sleepHours" | "stress" | "phase"
  >,
): Partial<Record<VolumeGroup, VolumeTarget>> {
  const [lo, hi] = V.series_semanales_por_experiencia[input.experience] as [
    number,
    number,
  ];
  const [elo, ehi] = V.series_extra_prioridad[input.experience] as [
    number,
    number,
  ];
  const prio = new Set(priorityGroups(input.priorities));
  const deficit = input.phase?.startsWith("deficit") ?? false;
  const big = new Set<string>(V.grupos_grandes);
  const groups = [...new Set<VolumeGroup>([...TARGET_GROUPS, ...prio])];
  const out: Partial<Record<VolumeGroup, VolumeTarget>> = {};
  for (const g of groups) {
    const priority = prio.has(g);
    const max = Math.min(
      V.series_semanales_max_prudente,
      hi + (priority ? ehi : 0),
    );
    let t = lo + (priority ? elo : 0);
    if (lowRecovery(input))
      t = Math.round(t * (1 + V.volumen_ajuste_sueno_estres_pct));
    if (prio.size && !priority) t = Math.max(t, V.series_min_no_prioritario);
    if (deficit && big.has(g))
      t = Math.max(t, V.series_min_deficit_grupos_grandes);
    out[g] = { target: Math.min(t, max), max, priority };
  }
  return out;
}

// ─────────────────────────────────── paso 4: candidatos y puntuación (5.4)

type Ctx = {
  input: EngineInput;
  inventory: Set<string>;
  machines: Set<string>;
  joints: string[];
  injuryRules: ReturnType<typeof injuryRulesFor>;
  liked: string[];
  disliked: string[];
  seed: string;
  /** Familias ya usadas en la semana (no redundante, §5.4). */
  weekFamilies: Map<string, number>;
};

const words = (text: string | undefined) =>
  norm(text ?? "")
    .split(/[^a-z0-9ñ]+/)
    .filter((w) => w.length >= 4);

const DEFAULT_ROLES = ["principal", "alternativa"];

/** Filtro duro (§5.4 paso 1): rol, equipo, lesiones y experiencia. */
export function isValidFor(
  e: EngineExercise,
  action: RoutineAction,
  ctx: Pick<Ctx, "inventory" | "joints" | "injuryRules" | "input">,
): boolean {
  if (!action.families.includes(e.family)) return false;
  if (!(action.roles ?? DEFAULT_ROLES).includes(e.role ?? "")) return false;
  if (action.isolationOnly && isCompound(e)) return false;
  return canDo(e, ctx);
}

/**
 * Lo que la persona puede hacer, sin mirar el hueco (§5.4 paso 1): su equipo,
 * sus molestias y su experiencia. Lo usa también el cambio por otro músculo y
 * la rutina armada a mano (RUT-EQUIPO-01, RUT-LESION-01).
 */
export function canDo(
  e: EngineExercise,
  ctx: Pick<Ctx, "inventory" | "joints" | "injuryRules" | "input">,
): boolean {
  if (!e.equipment.every((id) => ctx.inventory.has(id))) return false;
  if (
    ctx.joints.some(
      (j) => (e.jointLoad[j] ?? 0) >= V.carga_articular.excluye_desde,
    )
  )
    return false;
  if (avoidedBy(e.name, ctx.injuryRules)) return false;
  if (
    e.difficulty === "avanzado" &&
    !(V.dificultad_avanzada_desde_experiencia as string[]).includes(
      ctx.input.experience,
    )
  )
    return false;
  if (needsUnlistedBench(e, ctx.input.machineItems) && !hasBench(ctx.inventory))
    return false;
  if (needsUnlistedBall(e) && !hasBall(ctx.inventory)) return false;
  return true;
}

/** Puntaje interno (§5.4 paso 2). Nunca se muestra. */
export function scoreExercise(
  e: EngineExercise,
  ctx: Ctx,
  action?: Pick<RoutineAction, "id">,
): number {
  // Con cargas en casa o en el gimnasio, el peso corporal progresa peor.
  // Cuenta como «sin carga» lo que no usa ningún equipo cargable ni máquina
  // (peso corporal, bandas) y las flexiones y remos invertidos.
  const loads = e.equipment.some(
    (x) =>
      LOADABLE.has(x) ||
      ctx.input.machineItems.includes(x) ||
      x === "barra_z" ||
      x === "discos",
  );
  const unloaded =
    (!loads && !e.family.startsWith("dominada")) ||
    BODYWEIGHT_FAMILIES.has(e.family);
  const bodyweightPenalty =
    unloaded &&
    action?.id !== "abdomen" &&
    [...ctx.inventory].some((id) => LOADABLE.has(id))
      ? SEL.pesos.peso_corporal_con_cargas
      : 0;
  const w = SEL.pesos;
  const f =
    SEL.experiencia_factor_estabilidad_tecnica[ctx.input.experience] ?? 1;
  const stability = (e.stability ?? 5) / 10;
  const stabilityPart =
    ctx.input.trainingStyle === "libre"
      ? 1 - stability
      : stability *
        (ctx.input.trainingStyle === "maquinas"
          ? SEL.estilo_maquinas_factor_estabilidad
          : 1);
  const name = norm(e.name);
  const liked = ctx.liked.some((x) => name.includes(x));
  const disliked = ctx.disliked.some((x) => name.includes(x));
  const joint2 = ctx.joints.some(
    (j) => (e.jointLoad[j] ?? 0) >= V.carga_articular.cuidado_desde,
  );
  const profilePts =
    (SEL.perfil_puntos as Record<string, number>)[e.profile ?? "n/a"] ??
    SEL.perfil_puntos["n/a"];
  const confidencePts =
    (SEL.confianza_puntos as Record<string, number>)[e.confidence ?? "C"] ??
    SEL.confianza_puntos.C;
  return (
    1 +
    w.perfil * profilePts +
    w.estabilidad * f * stabilityPart +
    w.tecnica * f * (1 - (e.technique ?? 5) / 10) +
    w.confianza * confidencePts +
    w.gusto * ((liked ? 1 : 0) - (disliked ? 1 : 0)) -
    w.repetido_semana * Math.min(1, ctx.weekFamilies.get(e.family) ?? 0) -
    w.articulacion_carga_2 * (joint2 ? 1 : 0) -
    w.alternativa * (e.role === "alternativa" ? 1 : 0) -
    (e.needsReview ? w.alternativa : 0) +
    w.imagen * (e.hasImage ? 1 : 0) -
    bodyweightPenalty
  );
}

/**
 * Elige para un hueco (§5.4 paso 3 y §6.2): entre los candidatos a menos de
 * `variacion_semilla_pct` del mejor, decide la semilla del usuario. Devuelve
 * el elegido y las demás opciones de ese grupo (para la IA).
 */
function pick(
  pool: EngineExercise[],
  ctx: Ctx,
  slotKey: string,
  action: RoutineAction,
): { chosen: EngineExercise; options: EngineExercise[] } | null {
  if (!pool.length) return null;
  const scored = pool.map((e) => ({ e, s: scoreExercise(e, ctx, action) }));
  const best = Math.max(...scored.map((x) => x.s));
  const near = scored
    .filter((x) => best - x.s <= V.variacion_semilla_pct * Math.abs(best))
    .map((x) => x.e);
  const ranked = near
    .map((e) => ({ e, h: hash32(`${ctx.seed}|${slotKey}|${e.id}`) }))
    .sort((a, b) => a.h - b.h || a.e.id.localeCompare(b.e.id))
    .map((x) => x.e);
  const chosen = ranked[0]!;
  // Opciones para la IA: del mismo tipo y perfil, así la prescripción y el
  // volumen no cambian si elige otra.
  const options = ranked
    .slice(1)
    .filter((e) => e.kind === chosen.kind && e.profile === chosen.profile)
    .slice(0, 2);
  return { chosen, options };
}

// ──────────────────────────────────────── paso 5: prescripción (5.5)

const ARM_GROUPS = new Set(["biceps", "triceps"]);
const HIGH_REP_ACTIONS = new Set<ActionId>([
  "deltoide_medio",
  "pantorrilla",
  "abdomen",
]);

export function prescribe(
  action: RoutineAction,
  e: EngineExercise,
  sets: number,
  ctx: { input: EngineInput; machines: Set<string>; strengthMain: boolean },
): Prescription & { ruleIds: string[] } {
  const exp = ctx.input.experience;
  const compound = slotIsCompound(action, e);
  const machine = e.equipment.some((id) => ctx.machines.has(id));
  const R = V.reps;
  const reps: [number, number] = compound
    ? ctx.strengthMain
      ? (R.fuerza_basico as [number, number])
      : isBeginner(exp)
        ? (R.compuesto_principiante as [number, number])
        : exp === "2_5_anos" || exp === "mas_5_anos"
          ? (R.compuesto_avanzado as [number, number])
          : (R.compuesto as [number, number])
    : HIGH_REP_ACTIONS.has(action.id as ActionId)
      ? (R.laterales_pantorrilla_abdomen as [number, number])
      : ARM_GROUPS.has(action.group)
        ? [R.aislado[0]!, R.brazos_max]
        : (R.aislado as [number, number]);
  const rir: [number, number] = isBeginner(exp)
    ? (V.rir.principiante_inicio as [number, number])
    : ctx.strengthMain
      ? (V.rir.fuerza as [number, number])
      : compound && !machine
        ? (V.rir.compuesto_pesado as [number, number])
        : (V.rir.aislado_maquina as [number, number]);
  const D = V.descanso_seg;
  const short = ctx.input.sessionMinutes <= V.sesion_corta_min;
  const rest: [number, number] = compound
    ? short
      ? [D.minimo_compuesto, D.compuesto[0]!]
      : (D.compuesto as [number, number])
    : short
      ? [D.minimo_aislado, D.aislado[0]!]
      : (D.aislado as [number, number]);
  return {
    sets,
    repsMin: reps[0],
    repsMax: reps[1],
    rirMin: rir[0],
    rirMax: rir[1],
    restMin: rest[0],
    restMax: rest[1],
    failureOk: (!compound || machine) && rir[0] === 0,
    ruleIds: ["RUT-VOL-01", "RUT-RANGOS-01", "RUT-TEMPO-01"],
  };
}

// ────────────────────────────────────────────── el «por qué» del código

const PROFILE_WHY: Record<string, string> = {
  estirado: "carga el músculo estirado, donde más estimula",
  medio: "tensión pareja en todo el recorrido",
  acortado: "suma tensión en la contracción, complementa lo demás",
};

/**
 * El «por qué» corto que escribe el código (respaldo de la IA y base de lo
 * que ella redacta). Sin escalas 1–10: solo hechos del ejercicio.
 */
export function codeWhy(
  action: RoutineAction,
  e: EngineExercise,
  ctx: Pick<Ctx, "input" | "joints" | "machines">,
): string {
  const prio = new Set(priorityGroups(ctx.input.priorities));
  const label = `${action.label[0]!.toUpperCase()}${action.label.slice(1)}`;
  const group = GROUP_LABEL[action.group];
  // «Abdomen para abdomen» o «Extensión de cadera (glúteo) para glúteo» sobran.
  const parts = [
    action.label.toLowerCase().includes(group.toLowerCase())
      ? label
      : `${label} para ${group}`,
  ];
  const profile = PROFILE_WHY[e.profile ?? ""];
  if (profile) parts.push(profile);
  if (
    isBeginner(ctx.input.experience) &&
    e.equipment.some((id) => ctx.machines.has(id))
  )
    parts.push("guiado, para aprender la técnica y progresar seguro");
  if (prio.has(action.group)) parts.push("es tu prioridad");
  const careful = ctx.input.injuryZones.find((z) => {
    const j = ZONE_JOINT[z];
    return j && (e.jointLoad[j] ?? 0) === V.carga_articular.cuidado_desde;
  });
  if (careful)
    parts.push(
      `carga moderada para tu ${ZONE_LABEL[careful]}: solo en el rango sin dolor`,
    );
  return `${parts.join("; ")}.`;
}

// ─────────────────────────────────────────── armar, ajustar y repartir

type WorkSlot = {
  action: RoutineAction;
  exercise: EngineExercise;
  options: EngineExercise[];
  sets: number;
  key: string;
};
type WorkDay = DayTemplate & { slots: WorkSlot[] };

const dayMinutes = (d: WorkDay) =>
  d.slots.reduce(
    (t, s) => t + s.sets * minutesPerSet(slotIsCompound(s.action, s.exercise)),
    0,
  );

function weekVolume(days: WorkDay[]): Map<string, number> {
  const v = new Map<string, number>();
  for (const d of days)
    for (const s of d.slots)
      for (const g of Object.keys(s.exercise.groups))
        v.set(g, (v.get(g) ?? 0) + setsFor(s.exercise.groups, g, s.sets));
  return v;
}

/** Series directas (fracción 1) de un grupo en un día (tope por sesión). */
const directSetsInDay = (d: WorkDay, g: string) =>
  d.slots.reduce(
    (t, s) => t + ((s.exercise.groups[g] ?? 0) >= 1 ? s.sets : 0),
    0,
  );

/**
 * Ejercicios de un grupo en un día: por hueco o por músculo principal, como
 * los cuenta RUT-REDUND-01 (un hip thrust en el hueco de bisagra es glúteo).
 */
const exercisesForGroupInDay = (d: WorkDay, g: string) =>
  d.slots.filter((s) => s.action.group === g || s.exercise.primaryGroup === g)
    .length;

/** Grupos con alta carga en un día (RUT-CARGA-01). */
export function highLoadGroups(
  exercises: readonly Pick<EngineExercise, "kind" | "primaryGroup">[],
): Set<string> {
  return new Set(
    exercises
      .filter(
        (e) =>
          isCompound(e) &&
          e.primaryGroup &&
          HIGH_LOAD_GROUPS.has(e.primaryGroup),
      )
      .map((e) => e.primaryGroup!),
  );
}

const WEEKDAYS: Weekday[] = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"];
function combinations<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (items.length < k) return [];
  const [first, ...rest] = items;
  return [
    ...combinations(rest, k - 1).map((c) => [first!, ...c]),
    ...combinations(rest, k),
  ];
}

/** Todas las permutaciones de 0…n−1, en orden lexicográfico (la identidad primero). */
function permutations(n: number): number[][] {
  const go = (rest: number[]): number[][] =>
    rest.length <= 1
      ? [rest]
      : rest.flatMap((x, i) =>
          go([...rest.slice(0, i), ...rest.slice(i + 1)]).map((p) => [x, ...p]),
        );
  return go(Array.from({ length: n }, (_, i) => i));
}

/**
 * Reparto en la semana (§5.1): de los días que la persona puede, los que
 * dejan menos pares seguidos, y el orden de sesiones sin alta carga del
 * mismo músculo (ni full body) dos días seguidos. A igualdad, el orden del
 * split y los primeros días de la semana.
 */
function schedule(
  days: WorkDay[],
  trainingDays: readonly Weekday[] | undefined,
  sportDays: readonly Weekday[] = [],
): { order: number[]; weekdays: number[]; conflicts: number } {
  const n = days.length;
  const own = (trainingDays ?? [])
    .map((d) => WEEKDAYS.indexOf(d))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b);
  // Sin días propios: primero el reparto de siempre y, si con él no se puede
  // evitar la alta carga seguida (§5.7), cualquier otro de la semana. Con 5
  // días el de énfasis carga pierna y espalda: necesita un día aislado.
  const fallback = DEFAULT_WEEKDAYS[n];
  const sets =
    own.length >= n
      ? combinations(own, n)
      : fallback
        ? [
            fallback,
            ...combinations([0, 1, 2, 3, 4, 5, 6], n).filter(
              (c) => c.join() !== fallback.join(),
            ),
          ]
        : [own];
  const load = days.map((d) =>
    highLoadGroups(
      d.slots.map((s) => ({
        primaryGroup: s.exercise.primaryGroup,
        kind: slotIsCompound(s.action, s.exercise) ? "compuesto" : "aislado",
      })),
    ),
  );
  // Full body × 5 no puede evitar días seguidos: ahí manda solo la alta carga.
  const fullRule = n <= V.frecuencia_rango_hasta_dias;
  const sport = sportDays.map((d) => WEEKDAYS.indexOf(d)).filter((i) => i >= 0);
  const conflicts = (order: number[], wd: number[]) =>
    consecutivePairs(wd).filter(([i, j]) => {
      const a = order[i]!;
      const b = order[j]!;
      if (fullRule && days[a]!.type === "full" && days[b]!.type === "full")
        return true;
      return [...load[a]!].some((g) => load[b]!.has(g));
    }).length +
    // D-P9-06: pierna pesada el día antes del deporte cuenta igual.
    legBeforeSport(
      order.map((k) => load[k]!),
      wd,
      sport,
    ).length;
  let best: { order: number[]; weekdays: number[]; score: number } | null =
    null;
  for (const wd of sets)
    for (const order of permutations(n)) {
      const score = conflicts(order, wd) * 100 + consecutivePairs(wd).length;
      if (!best || score < best.score) best = { order, weekdays: wd, score };
    }
  return {
    order: best!.order,
    weekdays: best!.weekdays,
    conflicts: Math.floor(best!.score / 100),
  };
}

// ─────────────────────────────────────────────────────── el motor

export function buildRoutine(
  input: EngineInput,
  catalog: readonly EngineExercise[],
): EngineRoutine {
  const first = buildOnce(input, catalog, false);
  // §5.7: si con los días disponibles el énfasis no puede quedar aislado y
  // repite alta carga junto a otro día, se arma con aislados de las
  // prioridades; sus compuestos quedan en los días de torso y pierna.
  if (first.split.id !== "ul_enfasis5" || first.loadConflicts === 0)
    return first.routine;
  return buildOnce(input, catalog, true).routine;
}

function buildOnce(
  input: EngineInput,
  catalog: readonly EngineExercise[],
  emphasisIsolated: boolean,
): { routine: EngineRoutine; split: { id: SplitId }; loadConflicts: number } {
  const n = clampDays(input.daysPerWeek);
  const split = chooseSplit(input, n);
  const templates = splitDays(split.id, input, emphasisIsolated);
  const targets = volumeTargets(input);
  const prio = new Set(priorityGroups(input.priorities));
  const budget = input.sessionMinutes;
  const maxSets = V.series_por_ejercicio.max;
  const ctx: Ctx = {
    input,
    inventory: new Set(expandInventory(input.inventory)),
    machines: new Set(input.machineItems),
    joints: injuredJoints(input.injuryZones),
    injuryRules: injuryRulesFor(
      input.injuryZones.map((z) => ZONE_LABEL[z] ?? z),
    ),
    liked: words(input.liked),
    disliked: [...words(input.disliked), ...words(input.feared)],
    seed: String(input.seed),
    weekFamilies: new Map(),
  };
  const valid = new Map<string, EngineExercise[]>();
  const poolFor = (id: ActionId) => {
    if (!valid.has(id))
      valid.set(
        id,
        catalog.filter((e) => isValidFor(e, ACTION[id], ctx)),
      );
    return valid.get(id)!;
  };
  const unavailable = new Set<string>();
  const warnings = [...split.warnings];

  const fill = (
    day: WorkDay,
    dayIndex: number,
    id: ActionId,
  ): WorkSlot | null => {
    const action = ACTION[id];
    const pool = poolFor(id);
    if (!pool.length) {
      unavailable.add(action.label);
      return null;
    }
    const usedFamilies = new Set(day.slots.map((s) => s.exercise.family));
    const free = pool.filter((e) => !usedFamilies.has(e.family));
    const k = day.slots.filter((s) => s.action.id === id).length;
    const key = `d${dayIndex + 1}-${id}-${k + 1}`;
    const got = pick(free, ctx, `${split.id}|${key}`, action);
    if (!got) return null;
    ctx.weekFamilies.set(
      got.chosen.family,
      (ctx.weekFamilies.get(got.chosen.family) ?? 0) + 1,
    );
    return {
      action,
      exercise: got.chosen,
      options: got.options,
      sets: V.series_por_ejercicio.base,
      key,
    };
  };

  // Huecos del split con su ejercicio (§5.3 y §5.4).
  const days: WorkDay[] = templates.map((t) => ({ ...t, slots: [] }));
  days.forEach((day, i) => {
    for (const id of day.actions) {
      const slot = fill(day, i, id);
      if (slot) day.slots.push(slot);
    }
  });

  // §5.3: «aductores y glúteo medio, si son prioridad». Con glúteo o pierna
  // de prioridad entran una vez en la semana, en el día de pierna (o
  // completo) más corto que todavía admita otro ejercicio de ese grupo.
  const legPriority = input.priorities.some(
    (p) => p === "pierna" || p === "gluteo",
  );
  const coverage = new Set<string>();
  if (legPriority)
    for (const a of ROUTINE_ACTIONS) {
      if (a.coverage !== "prioridad_pierna") continue;
      if (days.some((d) => d.slots.some((s) => s.action.id === a.id))) continue;
      const order = days
        .map((day, i) => ({ day, i }))
        .filter(
          ({ day }) =>
            a.days.includes(day.type) &&
            exercisesForGroupInDay(day, a.group) <
              V.ejercicios_por_musculo_dia_max,
        )
        .sort((x, y) => dayMinutes(x.day) - dayMinutes(y.day) || x.i - y.i);
      for (const { day, i } of order) {
        const slot = fill(day, i, a.id);
        if (!slot) continue;
        const direct = (slot.exercise.groups[a.group] ?? 0) >= 1;
        if (
          direct &&
          directSetsInDay(day, a.group) + slot.sets > V.series_por_sesion_max
        ) {
          const used = ctx.weekFamilies.get(slot.exercise.family) ?? 1;
          ctx.weekFamilies.set(slot.exercise.family, used - 1);
          continue;
        }
        day.slots.push(slot);
        coverage.add(a.id);
        break;
      }
    }

  // Si la sesión no cabe ni con 2 series, se quitan primero los huecos
  // menos importantes (tier 3, luego 2) que no sean prioridad.
  // Días de la semana con trabajo de un grupo (por hueco o músculo principal).
  const daysWith = (g: string) =>
    days.filter((d) => exercisesForGroupInDay(d, g) > 0).length;
  for (const day of days) {
    while (dayMinutes(day) > budget) {
      // Primero lo que no deja a su músculo con menos de la frecuencia
      // mínima (RUT-FREC-01).
      const breaksFreq = (s: WorkSlot) =>
        exercisesForGroupInDay(day, s.action.group) === 1 &&
        daysWith(s.action.group) <= V.frecuencia_min_por_musculo;
      const removable = [...day.slots]
        .map((s, i) => ({ s, i }))
        .filter(
          ({ s }) =>
            s.action.tier > 1 &&
            !prio.has(s.action.group) &&
            !coverage.has(s.action.id),
        )
        .sort(
          (a, b) =>
            Number(breaksFreq(a.s)) - Number(breaksFreq(b.s)) ||
            b.s.action.tier - a.s.action.tier ||
            b.i - a.i,
        )[0];
      if (!removable) break;
      day.slots.splice(removable.i, 1);
    }
    if (dayMinutes(day) > budget)
      warnings.push(
        `${day.name} no cabe en ${budget} min ni con lo mínimo: dura ~${Math.round(dayMinutes(day))} min.`,
      );
  }

  // Volumen (§5.2): primero 3 series donde ya hay ejercicio directo; si no
  // alcanza, un hueco más en otro día (más frecuencia, no más series el
  // mismo día). Nunca pasa los topes ni el tiempo.
  // El alto del rango limita al grupo que se está llenando; lo que llega de
  // rebote a otros grupos solo respeta el tope prudente (RUT-VOLMAX-01).
  const caps = (extra: Record<string, number>, filling: string) => {
    const v = weekVolume(days);
    return Object.entries(extra).every(([g, add]) => {
      const max =
        g === filling
          ? (targets[g as VolumeGroup]?.max ?? V.series_semanales_max_prudente)
          : V.series_semanales_max_prudente;
      return add === 0 || (v.get(g) ?? 0) + add <= max;
    });
  };
  const contribution = (e: EngineExercise, sets: number) =>
    Object.fromEntries(
      Object.keys(e.groups).map((g) => [g, setsFor(e.groups, g, sets)]),
    );
  const raise = (g: string): boolean => {
    const options = days
      .flatMap((day) => day.slots.map((s) => ({ day, s })))
      .filter(
        ({ day, s }) =>
          (s.exercise.groups[g] ?? 0) >= 1 &&
          s.sets < maxSets &&
          // El tope por sesión vale para todo grupo directo del ejercicio
          // (una sentadilla también es glúteo directo).
          Object.entries(s.exercise.groups).every(
            ([h, f]) =>
              f < 1 || directSetsInDay(day, h) + 1 <= V.series_por_sesion_max,
          ) &&
          dayMinutes(day) +
            minutesPerSet(slotIsCompound(s.action, s.exercise)) <=
            budget &&
          caps(contribution(s.exercise, 1), g),
      )
      .sort(
        (a, b) =>
          Number(b.s.action.group === g) - Number(a.s.action.group === g) ||
          directSetsInDay(a.day, g) - directSetsInDay(b.day, g) ||
          dayMinutes(a.day) - dayMinutes(b.day),
      );
    const hit = options[0];
    if (!hit) return false;
    hit.s.sets += 1;
    return true;
  };
  const add = (g: VolumeGroup): boolean => {
    for (const id of EXTRA_ACTIONS[g] ?? []) {
      const action = ACTION[id];
      const order = days
        .map((day, i) => ({ day, i }))
        .filter(
          ({ day }) =>
            action.days.includes(day.type) &&
            !day.slots.some((s) => s.action.id === id) &&
            // En full body × 5 todos los días van seguidos: un compuesto
            // extra solo donde ese grupo ya tiene alta carga.
            !(
              split.id === "fb5" &&
              action.compound &&
              !day.slots.some(
                (s) =>
                  slotIsCompound(s.action, s.exercise) &&
                  s.exercise.primaryGroup === action.group,
              )
            ) &&
            // El día de énfasis es de las prioridades: un compuesto de otro
            // grupo le daría alta carga junto a los días de torso o pierna
            // (§5.7, RUT-CARGA-01).
            !(
              day.type === "enfasis" &&
              action.compound &&
              (emphasisIsolated || !prio.has(g))
            ) &&
            exercisesForGroupInDay(day, action.group) <
              V.ejercicios_por_musculo_dia_max,
        )
        .sort(
          (a, b) =>
            Number(directSetsInDay(a.day, g) > 0) -
              Number(directSetsInDay(b.day, g) > 0) ||
            dayMinutes(a.day) - dayMinutes(b.day) ||
            a.i - b.i,
        );
      for (const { day, i } of order) {
        const base = V.series_por_ejercicio.base;
        const slot = fill(day, i, id);
        if (!slot) continue;
        const fits =
          dayMinutes(day) +
            base * minutesPerSet(slotIsCompound(action, slot.exercise)) <=
            budget &&
          directSetsInDay(day, g) + base <= V.series_por_sesion_max &&
          // El ejercicio elegido puede ser de otro músculo principal (un hip
          // thrust en el hueco de bisagra): tampoco pasa el máximo del día.
          (!slot.exercise.primaryGroup ||
            slot.exercise.primaryGroup === action.group ||
            exercisesForGroupInDay(day, slot.exercise.primaryGroup) <
              V.ejercicios_por_musculo_dia_max) &&
          caps(contribution(slot.exercise, base), g);
        if (!fits) {
          const used = ctx.weekFamilies.get(slot.exercise.family) ?? 1;
          ctx.weekFamilies.set(slot.exercise.family, used - 1);
          continue;
        }
        day.slots.push(slot);
        return true;
      }
    }
    return false;
  };
  // RUT-FREC-01: un grupo que quedó en un solo día recibe primero su hueco
  // en otro (más frecuencia, §5.2), antes de repartir el resto del volumen.
  for (const g of TARGET_GROUPS as readonly VolumeGroup[]) {
    const n = daysWith(g);
    if (n > 0 && n < V.frecuencia_min_por_musculo && days.length > 1) add(g);
  }

  const stuck = new Set<string>();
  for (let guard = 0; guard < 200; guard++) {
    const v = weekVolume(days);
    const pending = (Object.keys(targets) as VolumeGroup[])
      .filter((g) => !stuck.has(g) && (v.get(g) ?? 0) < targets[g]!.target)
      .sort(
        (a, b) =>
          Number(targets[b]!.priority) - Number(targets[a]!.priority) ||
          (targets[b]!.target - (v.get(b) ?? 0)) / targets[b]!.target -
            (targets[a]!.target - (v.get(a) ?? 0)) / targets[a]!.target ||
          TARGET_GROUPS.indexOf(a as (typeof TARGET_GROUPS)[number]) -
            TARGET_GROUPS.indexOf(b as (typeof TARGET_GROUPS)[number]),
      );
    const g = pending[0];
    if (!g) break;
    if (raise(g) || add(g)) continue;
    stuck.add(g);
  }

  // Orden en la sesión (§5.3): compuestos y prioridad primero.
  for (const day of days)
    day.slots.sort(
      (a, b) =>
        Number(b.action.compound) - Number(a.action.compound) ||
        Number(prio.has(b.action.group)) - Number(prio.has(a.action.group)),
    );

  // Semana: días y orden sin alta carga seguida.
  const { order, weekdays, conflicts } = schedule(
    days,
    input.trainingDays,
    input.sportDays,
  );
  const ordered = order.map((i) => days[i]!);

  const volume: EngineRoutine["volume"] = {};
  const finalVolume = weekVolume(ordered);
  for (const [g, sets] of finalVolume) {
    const t = targets[g as VolumeGroup];
    if (!t && sets === 0) continue;
    volume[g as VolumeGroup] = {
      sets: round1(sets),
      min: t?.target ?? null,
      max: t?.max ?? V.series_semanales_max_prudente,
    };
  }
  const shortByTime: VolumeGroup[] = [];
  const shortText: string[] = [];
  let missingSets = 0;
  for (const [g, t] of Object.entries(targets)) {
    const got = finalVolume.get(g) ?? 0;
    if (got >= t.target) continue;
    shortByTime.push(g as VolumeGroup);
    shortText.push(
      `${GROUP_LABEL[g as VolumeGroup]} ~${round1(got)} de ${t.target}`,
    );
    missingSets += t.target - got;
  }
  if (shortByTime.length) {
    // Lo que falta, repartido en los días, al ritmo de un aislado (§5.2).
    const extra = Math.ceil(
      (missingSets * V.minutos_por_serie.aislado) / days.length,
    );
    const options = [
      `subir a unos ${input.sessionMinutes + extra} min por sesión`,
      days.length < V.dias_pesas_rango[1]!
        ? `agregar un día (${days.length + 1} en vez de ${days.length})`
        : null,
      "aceptar un poco menos de series en esos músculos: la rutina ya está armada así",
    ].filter(Boolean);
    warnings.push(
      `Con ${days.length} días de ${input.sessionMinutes} min no cabe todo el volumen semanal (${shortText.join("; ")}). Opciones: ${options.map((o, i) => `${i + 1}) ${o}`).join("; ")}.`,
    );
  }
  if (unavailable.size)
    warnings.push(
      `Con tu equipo y tus molestias no hay un ejercicio válido para: ${[...unavailable].join(", ")}.`,
    );

  const strength = input.goal === "ganar_fuerza";
  const notes: string[] = [];
  if (isBeginner(input.experience)) {
    const [a, b] = V.rir.principiante_inicio_semanas as [number, number];
    notes.push(
      `Primeras ${a}–${b} semanas: deja ${V.rir.principiante_inicio[0]}–${V.rir.principiante_inicio[1]} repeticiones en reserva mientras aprendes la técnica. Después baja a ${V.rir.compuesto_pesado[0]}–${V.rir.compuesto_pesado[1]} en los compuestos libres y ${V.rir.aislado_maquina[0]}–${V.rir.aislado_maquina[1]} en máquinas y aislados.`,
    );
  }
  notes.push(
    "Fallo solo en máquinas y aislados; en sentadilla, peso muerto y los compuestos libres, sin llegar al fallo. Sin tempo fijo: sube controlado y baja sin dejar caer.",
  );

  const routine: EngineRoutine = {
    split: {
      id: split.id,
      label: SPLIT_LABEL[split.id],
      styleRef: split.styleRef,
      why: split.why,
    },
    days: ordered.map((day, i) => {
      let strengthMain = strength;
      const slots = day.slots.map((s) => {
        const main = strengthMain && slotIsCompound(s.action, s.exercise);
        if (main) strengthMain = false;
        const { ruleIds, ...rx } = prescribe(s.action, s.exercise, s.sets, {
          input,
          machines: ctx.machines,
          strengthMain: main,
        });
        return {
          key: s.key,
          action: s.action.id as ActionId,
          exercise: s.exercise,
          options: s.options,
          ...rx,
          why: codeWhy(s.action, s.exercise, ctx),
          ruleIds,
        };
      });
      return {
        name: day.name,
        type: day.type,
        weekday: weekdays[i]!,
        minutes: Math.round(dayMinutes(day)),
        slots,
      };
    }),
    volume,
    unavailable: [...unavailable],
    shortByTime,
    warnings,
    notes,
  };
  return { routine, split, loadConflicts: conflicts };
}

/** Los ejercicios de la rutina como los lee `checkRoutine`. */
export function routineForCheck(r: Pick<EngineRoutine, "days">) {
  return r.days.map((d) => ({
    name: d.name,
    exercises: d.slots.map((s) => ({
      name: s.exercise.name,
      fn: null,
      profile: s.exercise.profile,
      sets: s.sets,
      restSeconds: s.restMin,
      family: s.exercise.family,
      // Para el validador cuenta el hueco: un aislado no da alta carga.
      kind: slotIsCompound(ACTION[s.action], s.exercise)
        ? "compuesto"
        : "aislado",
      primaryGroup: s.exercise.primaryGroup,
      groups: s.exercise.groups,
      equipment: s.exercise.equipment,
      jointLoad: s.exercise.jointLoad,
      prescription: {
        repsMin: s.repsMin,
        repsMax: s.repsMax,
        rirMin: s.rirMin,
        rirMax: s.rirMax,
        restMin: s.restMin,
        restMax: s.restMax,
      },
      why: s.why,
    })),
  }));
}

// ──────────────────────────────── piezas sueltas (rutina armada a mano)

/** Lo que el filtro y la prescripción necesitan de la persona, sin armar rutina. */
export function personContext(input: EngineInput) {
  return {
    input,
    inventory: new Set(expandInventory(input.inventory)),
    machines: new Set(input.machineItems),
    joints: injuredJoints(input.injuryZones),
    injuryRules: injuryRulesFor(
      input.injuryZones.map((z) => ZONE_LABEL[z] ?? z),
    ),
  };
}

/** El hueco de la §5.3 de un ejercicio; sin hueco, uno de su grupo principal. */
export function actionFor(e: EngineExercise): RoutineAction {
  const action = actionOfFamily(e.family);
  if (action) return action;
  const group = (e.primaryGroup ?? "abdomen") as VolumeGroup;
  return {
    id: "libre",
    label: `Trabajo de ${GROUP_LABEL[group] ?? group}`,
    group,
    families: [e.family],
    compound: isCompound(e),
    days: [],
    tier: 3,
    coverage: "no",
  };
}

/**
 * La prescripción del método para un ejercicio elegido a mano: la de su hueco
 * con las series base (RUT-VOL-01), y su «por qué» del código. Los números
 * salen de `prescribe` (reglas.json), nunca de la pantalla.
 */
export function prescriptionFor(
  e: EngineExercise,
  input: EngineInput,
): Prescription & { why: string; compound: boolean } {
  const ctx = personContext(input);
  const action = actionFor(e);
  const { ruleIds: _ids, ...rx } = prescribe(
    action,
    e,
    V.series_por_ejercicio.base,
    { input, machines: ctx.machines, strengthMain: false },
  );
  void _ids;
  return {
    ...rx,
    why: codeWhy(action, e, ctx),
    compound: slotIsCompound(action, e),
  };
}
