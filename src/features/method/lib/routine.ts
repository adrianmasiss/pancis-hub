/**
 * Rutina del Método AMS: lesiones (Guía §7.2), la lista de control de la
 * especificación §5.7 (`checkRoutine`) y la semana con pasos y cardio
 * (§7.5). El motor que arma la rutina está en `routine-engine.ts`. Puro.
 */
import { validateHardLimits, type TrainingCandidate } from "./hard-limits";
import reglas from "../reglas.json";
import { expandInventory } from "./equipment";
import type { MethodProfile } from "./profile";
import type { MethodPhase } from "./targets";
import {
  GROUP_LABEL,
  HIGH_LOAD_GROUPS,
  PRIORITY_TO_GROUPS,
  ROUTINE_ACTIONS,
  TARGET_GROUPS,
  actionOfFamily,
  type VolumeGroup,
} from "./routine-actions";

const R = reglas.valores;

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

const span = (r: readonly number[]) => `${r[0]}–${r[1]}`;

export const PAIN_RULE = `Regla de dolor: molestia de ${R.dolor.entrenable_max_de_10}/10 o menos que no empeora al día siguiente se puede entrenar; dolor agudo o mayor, cambia el ejercicio; si sigue ${span(R.dolor.consulta_tras_semanas)} semanas o hay hinchazón, ve al fisioterapeuta o al médico.`;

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
  /** Función AMS del catálogo (dsf_function), para rutinas sin etiquetas v2. */
  fn: string | null;
  profile?: string | null;
  sets: number;
  restSeconds?: number | null;
  // Etiquetas v2 (§5.4): con ellas el validador revisa la lista 5.7 entera.
  family?: string | null;
  kind?: string | null;
  primaryGroup?: string | null;
  groups?: Record<string, number> | null;
  equipment?: string[] | null;
  jointLoad?: Record<string, number> | null;
  prescription?: {
    repsMin: number | null;
    repsMax: number | null;
    rirMin: number | null;
    rirMax: number | null;
    restMin: number | null;
    restMax: number | null;
  } | null;
  why?: string | null;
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

/** §7.4 (rutinas sin etiquetas v2): lo que la semana tiene que cubrir. */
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

const isV2 = (e: RoutineExercise) => Boolean(e.groups && e.family);
const compoundOf = (e: RoutineExercise) =>
  e.kind ? e.kind === "compuesto" : Boolean(e.fn && COMPOUND.has(e.fn));

/** Minutos de una sesión: ~3,5 min por serie de compuesto y ~2,5 de aislado, con el descanso (§5.2). */
export function sessionMinutes(day: RoutineDayInput): number {
  const m = day.exercises.reduce(
    (t, e) =>
      t +
      e.sets *
        (compoundOf(e)
          ? R.minutos_por_serie.compuesto
          : R.minutos_por_serie.aislado),
    0,
  );
  return Math.round(m);
}

/** Grupos de volumen que un ejercicio trabaja de forma directa (fracción 1). */
function directGroups(e: RoutineExercise): string[] {
  if (e.groups)
    return Object.entries(e.groups)
      .filter(([, f]) => f >= 1)
      .map(([g]) => g);
  const g = GROUP[e.fn ?? ""];
  return g ? [g] : [];
}

/** Un día es full body si toca torso y pierna con `full_body_grupos_min_por_lado` grupos de cada lado. */
function isFullBody(day: RoutineDayInput) {
  const g = new Set(day.exercises.flatMap(directGroups));
  const upper = ["pecho", "espalda", "hombros"].filter((x) => g.has(x)).length;
  const lower = [
    ["cuadriceps", "cuádriceps"],
    ["isquios"],
    ["gluteos", "glúteo"],
  ].filter((xs) => xs.some((x) => g.has(x))).length;
  const min = R.full_body_grupos_min_por_lado;
  return upper >= min && lower >= min;
}

/** Días por defecto en la semana (0 = lunes), sin días seguidos de más. */
export const DEFAULT_WEEKDAYS: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 3, 4, 5],
};

/** Pares de sesiones en días seguidos (con la vuelta de domingo a lunes). */
export function consecutivePairs(
  weekdays: readonly number[],
): [number, number][] {
  const pairs: [number, number][] = [];
  if (weekdays.length < 2) return pairs;
  for (let i = 0; i < weekdays.length; i++) {
    const j = (i + 1) % weekdays.length;
    const a = weekdays[i]!;
    const b = weekdays[j]!;
    if (j === 0 ? a === 6 && b === 0 : b - a === 1) pairs.push([i, j]);
  }
  return pairs;
}

/** Grupos con alta carga: principal de un compuesto ese día (RUT-CARGA-01). */
export function dayHighLoad(day: RoutineDayInput): Set<string> {
  return new Set(
    day.exercises
      .filter(
        (e) =>
          compoundOf(e) &&
          e.primaryGroup &&
          HIGH_LOAD_GROUPS.has(e.primaryGroup),
      )
      .map((e) => e.primaryGroup!),
  );
}

/** Grupos de pierna con alta carga (cuádriceps, isquios, glúteo). */
export const LEG_HIGH_LOAD = new Set<string>([
  "cuadriceps",
  "isquios",
  "gluteos",
]);

/**
 * Sesiones con pierna de alta carga el día antes de un día de deporte
 * (D-P9-06): índices de sesión y los grupos. `weekdays[i]` es el día de la
 * sesión i (0 = lunes).
 */
export function legBeforeSport(
  loads: readonly Set<string>[],
  weekdays: readonly number[],
  sportWeekdays: readonly number[],
): { session: number; groups: string[] }[] {
  const sport = new Set(sportWeekdays);
  return loads.flatMap((load, i) => {
    const wd = weekdays[i];
    if (wd === undefined || !sport.has((wd + 1) % 7)) return [];
    const groups = [...load].filter((g) => LEG_HIGH_LOAD.has(g));
    return groups.length ? [{ session: i, groups }] : [];
  });
}

/** Lo que pide la §5.3 y falta en la semana (rutinas con etiquetas v2). */
function missingActions(
  days: RoutineDayInput[],
  legPriority: boolean,
): string[] {
  const have = new Set(
    days.flatMap((d) =>
      d.exercises.flatMap((e) => actionOfFamily(e.family)?.id ?? []),
    ),
  );
  return ROUTINE_ACTIONS.filter(
    (a) =>
      (a.coverage === "siempre" ||
        (legPriority && a.coverage === "prioridad_pierna")) &&
      !have.has(a.id),
  ).map((a) => a.label);
}

/**
 * Series por grupo en la semana y en cada sesión. Con etiquetas v2 cuenta
 * cada grupo con su fracción (desde `volumen_fraccion_cuenta_min`) en la
 * semana y solo el trabajo directo (fracción 1) en la sesión; sin ellas,
 * el grupo de la función AMS.
 */
export function routineVolume(days: RoutineDayInput[]): {
  week: Record<string, number>;
  sessions: Record<string, number>[];
} {
  const week: Record<string, number> = {};
  const sessions = days.map((d) => {
    const today: Record<string, number> = {};
    for (const e of d.exercises) {
      const groups =
        isV2(e) && e.groups
          ? Object.entries(e.groups)
          : e.fn && GROUP[e.fn]
            ? [[GROUP[e.fn]!, 1] as [string, number]]
            : [];
      for (const [g, f] of groups) {
        if (f >= R.volumen_fraccion_cuenta_min)
          week[g] = (week[g] ?? 0) + f * e.sets;
        if (f >= 1) today[g] = (today[g] ?? 0) + e.sets;
      }
    }
    return today;
  });
  for (const g of Object.keys(week)) week[g] = Math.round(week[g]! * 10) / 10;
  return { week, sessions };
}

/** Lo que el validador único (§9.1) necesita de una rutina. */
export function trainingCandidate(
  days: RoutineDayInput[],
  specialization?: TrainingCandidate["specialization"],
): TrainingCandidate {
  const { week, sessions } = routineVolume(days);
  return {
    daysPerWeek: days.length,
    weeklySets: week,
    sessionSets: sessions,
    specialization: specialization ?? null,
  };
}

export type CheckOptions = {
  /** Minutos elegidos por sesión (±`sesion_tolerancia_pct`). */
  maxMinutes?: number;
  /** Día de la semana de cada sesión (0 = lunes). */
  weekdays?: readonly number[];
  /** Rango de series semanales por grupo (§5.2). */
  volume?: Partial<Record<string, { min: number | null; max: number }>>;
  /** Inventario del usuario (§3.4). */
  inventory?: readonly string[];
  /** Articulaciones con molestia (`joint_load_v2`) y zonas por nombre. */
  injuredJoints?: readonly string[];
  injuryZones?: readonly string[];
  /** Acciones sin ningún ejercicio posible con su equipo o lesión. */
  unavailable?: readonly string[];
  /** Grupos bajo su mínimo porque no caben en el tiempo (el motor ya lo avisó). */
  shortByTime?: readonly string[];
  /** Glúteo o pierna como prioridad: aductores y glúteo medio entran a la cobertura. */
  legPriority?: boolean;
  /**
   * Prioridades (pregunta 14): sus grupos pueden ir más de 3 veces con 4 días
   * (Plantillas R3: bíceps y tríceps 4 veces; R4: hombro y espalda 3–4).
   */
  priorities?: readonly string[];
  /** La semana con el cardio (para RUT-CARDIO-01). */
  week?: ReturnType<typeof weeklyPlan>;
  /**
   * Días del deporte, 0 = lunes (D-P9-06): el día antes no va pierna con
   * alta carga (RUT-DEPORTE-01).
   */
  sportWeekdays?: readonly number[];
  /** Bloque de especialización de un avanzado (RUT-VOLMAX-01). */
  specialization?: TrainingCandidate["specialization"];
};

/**
 * La lista de control de la §5.7. Las rutinas con etiquetas v2 (las del
 * motor) se revisan entera; las guardadas antes, con la función AMS, en lo
 * que se puede (las demás revisiones necesitan datos que no tienen).
 */
export function checkRoutine(
  days: RoutineDayInput[],
  opts: CheckOptions = {},
): RoutineCheck[] {
  const n = days.length;
  const [minDays, maxDays] = R.dias_pesas_rango as [number, number];
  const short = n <= R.frecuencia_no_aplica_hasta_dias;
  const v2 = days.length > 0 && days.every((d) => d.exercises.every(isV2));
  const weekdays =
    opts.weekdays && opts.weekdays.length === n
      ? opts.weekdays
      : (DEFAULT_WEEKDAYS[n] ?? []);
  const pairs = consecutivePairs(weekdays);

  // Frecuencia: días con trabajo directo de cada grupo.
  const freq = new Map<string, number>();
  for (const d of days)
    for (const g of new Set(d.exercises.flatMap(directGroups)))
      freq.set(g, (freq.get(g) ?? 0) + 1);
  const watched = v2
    ? new Set<string>([...TARGET_GROUPS, "pantorrilla", "abdomen"])
    : null;
  const lowFreq = [...freq]
    .filter(
      ([g, f]) =>
        (!watched || watched.has(g)) && f < R.frecuencia_min_por_musculo,
    )
    .map(([g]) => GROUP_LABEL[g as VolumeGroup] ?? g);
  // «2–3 veces» de la Base (§«Menos es más»), salvo las prioridades: R3–R5
  // las entrenan 3–4 veces con 4 días.
  const prioritized = new Set<string>(
    (opts.priorities ?? []).flatMap((p) => PRIORITY_TO_GROUPS[p] ?? []),
  );
  const highFreq =
    n <= R.frecuencia_rango_hasta_dias
      ? [...freq]
          .filter(
            ([g, f]) =>
              (!watched || watched.has(g)) &&
              f > R.frecuencia_max_por_musculo &&
              !prioritized.has(g),
          )
          .map(([g]) => GROUP_LABEL[g as VolumeGroup] ?? g)
      : [];

  // Redundancia: misma familia, misma función y perfil, o más de 2 por músculo.
  const redundant: string[] = [];
  for (const d of days) {
    const perGroup = new Map<string, number>();
    const seen = new Set<string>();
    for (const e of d.exercises) {
      const g = v2 ? e.primaryGroup : GROUP[e.fn ?? ""];
      if (g) perGroup.set(g, (perGroup.get(g) ?? 0) + 1);
      const key = v2 ? `f|${e.family}` : `${e.fn}|${e.profile ?? ""}`;
      if ((v2 || (e.fn && e.fn !== "no_fuerza")) && seen.has(key))
        redundant.push(
          `${d.name}: dos ejercicios de ${(v2 ? e.family! : e.fn!).replace(/_/g, " ")}`,
        );
      seen.add(key);
    }
    for (const [g, c] of perGroup)
      if (c > R.ejercicios_por_musculo_dia_max)
        redundant.push(
          `${d.name}: ${c} ejercicios de ${GROUP_LABEL[g as VolumeGroup] ?? g}`,
        );
  }

  // Cobertura.
  const fns = new Set(days.flatMap((d) => d.exercises.map((e) => e.fn)));
  const unavailable = new Set(opts.unavailable ?? []);
  const missingAll = v2
    ? missingActions(days, Boolean(opts.legPriority))
    : COVERAGE.filter((c) => !c.fns.some((f) => fns.has(f))).map(
        (c) => c.label,
      );
  const missing = missingAll.filter((m) => !unavailable.has(m));
  const impossible = missingAll.filter((m) => unavailable.has(m));

  // Duración: ±10 % del tiempo elegido (§5.7).
  const minutes = days.map(sessionMinutes);
  const max = opts.maxMinutes ?? 60;
  const tol = R.sesion_tolerancia_pct;
  const long = days.filter((_, i) => minutes[i]! > max * (1 + tol));
  const shortDays = days.filter((_, i) => minutes[i]! < max * (1 - tol));

  // Días seguidos: full body (coach) y alta carga del mismo músculo (§5.1).
  const fullPairs =
    n <= R.frecuencia_rango_hasta_dias
      ? pairs.filter(([i, j]) => isFullBody(days[i]!) && isFullBody(days[j]!))
      : [];
  const load = days.map(dayHighLoad);
  const loadPairs = pairs.flatMap(([i, j]) => {
    const both = [...load[i]!].filter((g) => load[j]!.has(g));
    return both.length
      ? [
          `${days[i]!.name} y ${days[j]!.name}: ${both.map((g) => GROUP_LABEL[g as VolumeGroup] ?? g).join(", ")}`,
        ]
      : [];
  });

  // SEG-VALIDA-01: días y topes de volumen los decide el validador único.
  const limits = validateHardLimits({
    person: { sex: null },
    training: trainingCandidate(days, opts.specialization),
  }).violations.filter((v) => v.blocking);
  const daysOk = !limits.some((v) => v.id === "dias_pesas");
  const checks: RoutineCheck[] = [
    {
      id: "RUT-DIAS-01",
      label: "Días de pesas",
      ok: daysOk,
      detail: daysOk
        ? `${n} días`
        : `${n} días: el método usa ${minDays}–${maxDays}; el resto va a cardio o deporte`,
    },
    {
      id: "RUT-FREC-01",
      label:
        n <= R.frecuencia_rango_hasta_dias
          ? `Cada músculo ${R.frecuencia_min_por_musculo}–${R.frecuencia_max_por_musculo} veces por semana`
          : `Cada músculo al menos ${R.frecuencia_min_por_musculo} veces por semana`,
      ok: short || (lowFreq.length === 0 && highFreq.length === 0),
      detail: lowFreq.length
        ? `Solo 1 vez: ${lowFreq.join(", ")}`
        : highFreq.length
          ? `Más de ${R.frecuencia_max_por_musculo} veces: ${highFreq.join(", ")}`
          : "Bien repartido",
    },
    {
      id: "RUT-REDUND-01",
      label: `1–${R.ejercicios_por_musculo_dia_max} ejercicios por músculo al día, sin repetir estímulo`,
      ok: redundant.length === 0,
      detail: redundant.length
        ? redundant.slice(0, 3).join("; ")
        : "Sin redundancia",
    },
    {
      id: "RUT-DURACION-01",
      label: `Cada sesión cabe en ${max} min (±${Math.round(tol * 100)} %)`,
      ok: long.length === 0,
      detail: long.length
        ? `Se alargan: ${long.map((d) => d.name).join(", ")} (~${Math.max(...minutes)} min)`
        : shortDays.length
          ? `~${Math.min(...minutes)}–${Math.max(...minutes)} min: algunas sesiones quedan más cortas porque el volumen empieza en la parte baja del rango`
          : `~${Math.min(...minutes)}–${Math.max(...minutes)} min`,
    },
    {
      id: "RUT-COBERTURA-01",
      label: "Cubre todos los patrones de la semana",
      ok: short || missing.length === 0,
      detail: [
        missing.length ? `Falta: ${missing.join(", ")}` : "Completo",
        impossible.length
          ? `sin ejercicio posible con tu equipo o tus molestias: ${impossible.join(", ")}`
          : "",
      ]
        .filter(Boolean)
        .join("; "),
    },
    {
      id: "RUT-FULLBODY-01",
      label: "Sin full body dos días seguidos",
      ok: fullPairs.length === 0,
      detail: fullPairs.length
        ? `Seguidos: ${fullPairs.map(([i, j]) => `${days[i]!.name} y ${days[j]!.name}`).join("; ")}`
        : days.some(isFullBody)
          ? "Con al menos un día de descanso entre sesiones de cuerpo completo"
          : "No aplica",
    },
  ];

  if (v2)
    checks.push({
      id: "RUT-CARGA-01",
      label: "Sin el mismo músculo con alta carga dos días seguidos",
      ok: loadPairs.length === 0,
      detail: loadPairs.length ? loadPairs.join("; ") : "Bien repartido",
    });

  if (
    v2 &&
    opts.sportWeekdays?.length &&
    opts.weekdays?.length === days.length
  ) {
    const before = legBeforeSport(load, opts.weekdays, opts.sportWeekdays);
    checks.push({
      id: "RUT-DEPORTE-01",
      label: "Sin pierna pesada el día antes del deporte",
      ok: before.length === 0,
      detail: before.length
        ? before
            .map(
              (b) =>
                `${days[b.session]!.name}: ${b.groups.map((g) => GROUP_LABEL[g as VolumeGroup] ?? g).join(", ")}`,
            )
            .join("; ")
        : "Bien repartido",
    });
  }

  if (opts.volume && v2) {
    const { week: weekSets } = routineVolume(days);
    const week = new Map(Object.entries(weekSets));
    const perSession = limits
      .filter((v) => v.id === "volumen_sesion")
      .map((v) => v.text);
    const off: string[] = [];
    const timeShort: string[] = [];
    const shortOk = new Set(opts.shortByTime ?? []);
    for (const [g, s] of week) {
      const r = opts.volume[g];
      const label = GROUP_LABEL[g as VolumeGroup] ?? g;
      const sets = Math.round(s * 10) / 10;
      if (r?.min != null && s < r.min)
        (shortOk.has(g) ? timeShort : off).push(
          `${label}: ${sets} (mínimo ${r.min})`,
        );
      if (
        limits.some(
          (v) => v.id === "volumen_semana" && v.text.startsWith(`${g}:`),
        )
      )
        off.push(`${label}: ${sets} (tope ${R.series_semanales_max_prudente})`);
    }
    for (const [g, r] of Object.entries(opts.volume))
      if (r?.min && !week.has(g))
        off.push(`${GROUP_LABEL[g as VolumeGroup] ?? g}: 0 (mínimo ${r.min})`);
    checks.push({
      id: "RUT-VOLSEM-01",
      label: "Volumen semanal por músculo dentro del rango",
      ok: off.length === 0 && perSession.length === 0,
      detail:
        [...off, ...perSession].slice(0, 4).join("; ") ||
        (timeShort.length
          ? `Dentro del tope; por tiempo, bajo el mínimo (avisado): ${timeShort.slice(0, 4).join("; ")}`
          : "Dentro del rango y del tope prudente"),
    });
  }

  if (opts.inventory) {
    const inv = new Set(expandInventory(opts.inventory));
    const bad = days.flatMap((d) =>
      d.exercises
        .filter((e) => e.equipment && !e.equipment.every((x) => inv.has(x)))
        .map((e) => e.name),
    );
    checks.push({
      id: "RUT-EQUIPO-01",
      label: "Solo equipo disponible",
      ok: bad.length === 0,
      detail: bad.length
        ? `Necesitan equipo que no tienes: ${bad.slice(0, 3).join(", ")}`
        : "Todo se hace con tu equipo",
    });
  }

  if (opts.injuredJoints || opts.injuryZones) {
    const joints = opts.injuredJoints ?? [];
    const rules = injuryRulesFor(opts.injuryZones ?? []);
    const bad = days.flatMap((d) =>
      d.exercises
        .filter(
          (e) =>
            joints.some(
              (j) => (e.jointLoad?.[j] ?? 0) >= R.carga_articular.excluye_desde,
            ) || avoidedBy(e.name, rules),
        )
        .map((e) => e.name),
    );
    checks.push({
      id: "RUT-LESION-01",
      label: "Ningún ejercicio contraindicado por tus molestias",
      ok: bad.length === 0,
      detail: bad.length
        ? `Cargan una zona con molestia: ${bad.slice(0, 3).join(", ")}`
        : joints.length || rules.length
          ? "Nada carga fuerte tus zonas con molestia"
          : "Sin molestias declaradas",
    });
  }

  if (v2) {
    const incomplete = days.flatMap((d) =>
      d.exercises
        .filter((e) => {
          const p = e.prescription;
          return (
            !p ||
            e.sets < 1 ||
            [
              p.repsMin,
              p.repsMax,
              p.rirMin,
              p.rirMax,
              p.restMin,
              p.restMax,
            ].some((x) => x === null || x === undefined) ||
            !e.why?.trim()
          );
        })
        .map((e) => e.name),
    );
    checks.push({
      id: "RUT-PORQUE-01",
      label: "Cada ejercicio con series, reps, RIR, descanso y su porqué",
      ok: incomplete.length === 0,
      detail: incomplete.length
        ? `Incompletos: ${incomplete.slice(0, 3).join(", ")}`
        : "Completo",
    });
  }

  if (opts.week) {
    const bad = opts.week.days.flatMap((d) =>
      d.lifting
        ? d.cardio
            .filter((c) => c.timing === "antes")
            .map((c) => `${d.weekday}: ${c.what}`)
        : [],
    );
    const legBad = opts.legPriority
      ? opts.week.days.flatMap((d) =>
          d.cardio
            .filter((c) => c.kind === "intervalos" && /elíptica/.test(c.what))
            .map((c) => `${d.weekday}: ${c.what}`),
        )
      : [];
    checks.push({
      id: "RUT-CARDIO-01",
      label: "Cardio o deporte separado de las pesas, o después",
      ok: bad.length === 0 && legBad.length === 0,
      detail:
        [...bad, ...legBad].join("; ") ||
        (opts.legPriority
          ? "En otros días o después de las pesas; con bici o caminata inclinada para cuidar la pierna"
          : "En otros días o después de las pesas"),
    });
  }

  return checks;
}

/** Lo que falla como texto (notas de la rutina). */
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
const WEEK_IDS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"];

export type WeekCardio = {
  kind: "deporte" | "intervalos" | "zona2" | "caminata";
  what: string;
  /** «otro_dia» en día sin pesas; «despues» o «separado» (varias horas) en día de pesas. */
  timing: "otro_dia" | "despues" | "separado" | "antes";
};

/**
 * §7.5 y §5.7: los días de pesas sin full body seguido, 10.000 pasos todos
 * los días, caminata inclinada después de pesas si la prioridad es la grasa,
 * 1 sesión de intervalos y 1 de zona 2 (el deporte reemplaza la de calidad).
 * El cardio va en otro día o después de las pesas; si la pierna es
 * prioridad, en bici o caminata inclinada. Sin comer extra por el cardio.
 */
export function weeklyPlan(input: {
  dayNames: string[];
  phase: MethodPhase | null;
  sport: "ninguno" | "cardio" | "deporte" | "correr";
  stepsGoal?: number;
  /** Día de cada sesión (0 = lunes); sin él, el reparto por defecto. */
  weekdays?: readonly number[];
  legPriority?: boolean;
  /** Días de deporte o cardio por semana (pregunta 15). */
  sportDays?: number;
  /** Qué días es el deporte, 0 = lunes (D-P9-06); manda sobre `sportDays`. */
  sportWeekdays?: readonly number[];
}): {
  days: {
    weekday: string;
    what: string;
    lifting: boolean;
    cardio: WeekCardio[];
  }[];
  notes: string[];
} {
  const n = input.dayNames.length;
  const slots =
    input.weekdays && input.weekdays.length === n
      ? [...input.weekdays]
      : (DEFAULT_WEEKDAYS[n] ?? DEFAULT_WEEKDAYS[4]!);
  const lifting = new Map(slots.map((s, i) => [s, input.dayNames[i]!]));
  // El día sin cardio (domingo por defecto) queda de descanso.
  const rest = WEEK_IDS.indexOf(R.cardio_semana.dia_sin_cardio);
  const free = WEEK.map((_, i) => i).filter(
    (i) => !lifting.has(i) && i !== rest,
  );
  const fat = input.phase?.startsWith("deficit") ?? false;
  const leg = Boolean(input.legPriority);
  const cardio = new Map<number, WeekCardio[]>();
  const push = (day: number, c: WeekCardio) =>
    cardio.set(day, [...(cardio.get(day) ?? []), c]);

  const sportSessions =
    input.sport === "deporte" || input.sport === "correr"
      ? Math.max(1, input.sportDays ?? 1)
      : 0;
  const sportLabel =
    input.sport === "correr"
      ? "Tu carrera (reemplaza los intervalos)"
      : "Tu deporte (reemplaza los intervalos)";
  const freeQueue = [...free];
  const fixed = sportSessions ? [...(input.sportWeekdays ?? [])] : [];
  for (const day of fixed) {
    const lift = lifting.has(day);
    push(day, {
      kind: "deporte",
      what: lift
        ? `${sportLabel}: separado de las pesas por varias horas, o después de ellas`
        : sportLabel,
      timing: lift ? "separado" : "otro_dia",
    });
    const at = freeQueue.indexOf(day);
    if (at >= 0) freeQueue.splice(at, 1);
  }
  for (let k = 0; k < (fixed.length ? 0 : sportSessions); k++) {
    const day = freeQueue.shift();
    if (day !== undefined)
      push(day, { kind: "deporte", what: sportLabel, timing: "otro_dia" });
    else {
      // Más deporte que días libres: en un día de pesas, separado.
      const liftDay = slots[k % slots.length]!;
      push(liftDay, {
        kind: "deporte",
        what: `${sportLabel}: separado de las pesas por varias horas, o después de ellas`,
        timing: "separado",
      });
    }
  }
  if (!sportSessions) {
    const day = freeQueue.shift();
    if (day !== undefined)
      push(day, {
        kind: "intervalos",
        what: leg
          ? `Intervalos en bici (${span(R.cardio_semana.intervalos_min)} min)`
          : `Intervalos en bici o elíptica (${span(R.cardio_semana.intervalos_min)} min)`,
        timing: "otro_dia",
      });
  }
  const z2 = freeQueue.shift();
  if (z2 !== undefined)
    push(z2, {
      kind: "zona2",
      what: leg
        ? `Zona 2: ${span(R.cardio_semana.zona2_min)} min en bici o caminata inclinada, a ritmo de conversación`
        : `Zona 2: ${span(R.cardio_semana.zona2_min)} min a ritmo de conversación`,
      timing: "otro_dia",
    });
  if (fat)
    for (const s of slots)
      push(s, {
        kind: "caminata",
        what: `${span(R.cardio_semana.caminata_inclinada_min)} min de caminata inclinada (${span(R.cardio_semana.caminata_inclinada_pct)} %, ~${R.cardio_semana.caminata_kmh} km/h)`,
        timing: "despues",
      });

  const steps = (input.stepsGoal ?? 10000).toLocaleString("es-ES");
  return {
    days: WEEK.map((weekday, i) => {
      const c = cardio.get(i) ?? [];
      const lift = lifting.get(i);
      const what = lift
        ? [
            `Pesas: ${lift}`,
            ...c.map((x) =>
              x.timing === "despues" ? `después: ${x.what}` : x.what,
            ),
          ].join(" + ")
        : c.length
          ? c.map((x) => x.what).join(" + ")
          : "Descanso activo: solo tus pasos";
      return { weekday, what, lifting: Boolean(lift), cardio: c };
    }),
    notes: [
      `${steps} pasos todos los días, también sin pesas; la caminata cuenta.`,
      "El cardio va en otro día o después de las pesas, nunca antes.",
      fixed.length
        ? "Tu deporte se suma a las calorías de sus días (lo ves en «Hoy»); el resto del cardio ya está contado: no se come extra por él."
        : "El cardio ya está contado en tus calorías: no se come extra por él.",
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
