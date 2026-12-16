/**
 * Cambios a la rutina desde el chat (especificación §8.1–8.3): la IA
 * propone operaciones; este módulo las aplica sobre una foto de la rutina,
 * arma el antes y el después y la valida con la lista del método
 * (`checkRoutine`) y el validador único de límites duros (§9.1). Nada se
 * escribe aquí: la persona confirma.
 *
 * Puro: la rutina llega como `PlanSnapshot` (la misma foto que guardan las
 * versiones) y el catálogo, como parámetro.
 */
import {
  diffPlanSnapshots,
  type PlanSnapshot,
  type PlanVersionDifference,
  type VersionPlanExercise,
} from "@/features/training/lib/plan-versions";
import {
  validateHardLimits,
  type LimitPerson,
  type LimitViolation,
} from "./hard-limits";
import {
  checkRoutine,
  routineVolume,
  trainingCandidate,
  type CheckOptions,
  type RoutineCheck,
  type RoutineDayInput,
} from "./routine";
import reglas from "../reglas.json";

export type RoutineOp =
  | { op: "series"; dia: number; ejercicio: string; series: number }
  | { op: "reps"; dia: number; ejercicio: string; min: number; max: number }
  | { op: "reemplazar"; dia: number; ejercicio: string; por: string }
  | {
      op: "agregar";
      dia: number;
      ejercicio: string;
      series: number;
      repsMin?: number;
      repsMax?: number;
    }
  | { op: "quitar"; dia: number; ejercicio: string }
  | { op: "quitar_dia"; dia: number }
  /** La rutina entera por otra (recalcular con el motor). */
  | { op: "reemplazar_rutina"; rutina: PlanSnapshot };

/** Lo que el validador necesita de cada ejercicio del catálogo. */
export type CatalogExercise = {
  id: string;
  name: string;
  family: string | null;
  kind: string | null;
  primaryGroup: string | null;
  groups: Record<string, number> | null;
  equipment: string[] | null;
  jointLoad: Record<string, number> | null;
  profile: string | null;
};

export type RoutineEditLevel = "metodo" | "fuera" | "guardarrail";

export type RoutineEditResult = {
  after: PlanSnapshot;
  diff: PlanVersionDifference;
  /** Series semanales efectivas por grupo, antes y después. */
  volume: { group: string; before: number; after: number }[];
  daysBefore: number;
  daysAfter: number;
  checks: RoutineCheck[];
  violations: LimitViolation[];
  /**
   * Avisos del método que no son límite duro: hoy, más de
   * `series_por_ejercicio.max` series en un ejercicio (RUT-VOL-01).
   */
  methodNotes: { rule: "RUT-VOL-01"; text: string; alternative: string }[];
  level: RoutineEditLevel;
  errors: string[];
};

const EMPTY_PERSON: LimitPerson = {
  sex: null,
  ageYears: null,
  weightKg: null,
  bmr: null,
  leanMassKg: null,
  bodyFatPct: null,
  tracksMacros: false,
};

const round1 = (x: number) => Math.round(x * 10) / 10;

/** Aplica las operaciones. Lo que no se puede hacer va a `errors`. */
export function applyRoutineOps(
  before: PlanSnapshot,
  ops: RoutineOp[],
  catalog: ReadonlyMap<string, CatalogExercise>,
): { after: PlanSnapshot; errors: string[] } {
  const errors: string[] = [];
  let snap: PlanSnapshot = structuredClone(before);
  // «dia» es el dayIndex de la foto, no la posición: no se corre al quitar.
  const day = (i: number) => snap.days.find((x) => x.dayIndex === i);
  const nameOf = (id: string) => catalog.get(id)?.name;

  for (const o of ops) {
    if (o.op === "reemplazar_rutina") {
      snap = structuredClone(o.rutina);
      continue;
    }
    const d = day(o.dia);
    if (!d) {
      errors.push(`No existe el día ${o.dia + 1}.`);
      continue;
    }
    const label = d.name ?? `Día ${o.dia + 1}`;
    if (o.op === "quitar_dia") {
      // Los demás días conservan su índice: así el antes y el después
      // muestran el día que se quitó, no un corrimiento.
      snap.days.splice(snap.days.indexOf(d), 1);
      continue;
    }
    const idx = d.exercises.findIndex((e) => e.exerciseId === o.ejercicio);
    if (o.op === "agregar") {
      const name = nameOf(o.ejercicio);
      if (!name) {
        errors.push("Ese ejercicio no está en el catálogo.");
        continue;
      }
      if (idx >= 0) {
        errors.push(`${name} ya está en ${label}.`);
        continue;
      }
      d.exercises.push(
        newExercise(o.ejercicio, name, d.exercises.length, o.series, o),
      );
      continue;
    }
    if (idx < 0) {
      errors.push(`Ese ejercicio no está en ${label}.`);
      continue;
    }
    const e = d.exercises[idx]!;
    if (o.op === "series") e.sets = Math.max(1, Math.round(o.series));
    if (o.op === "reps") {
      const [a, b] = [Math.round(o.min), Math.round(o.max)];
      e.repsMin = Math.min(a, b);
      e.repsMax = Math.max(a, b);
    }
    if (o.op === "quitar") {
      d.exercises.splice(idx, 1);
      d.exercises.forEach((x, k) => (x.position = k));
    }
    if (o.op === "reemplazar") {
      const name = nameOf(o.por);
      if (!name) {
        errors.push("El ejercicio nuevo no está en el catálogo.");
        continue;
      }
      e.exerciseId = o.por;
      e.exerciseName = name;
    }
  }
  return { after: snap, errors };
}

function newExercise(
  id: string,
  name: string,
  position: number,
  sets: number,
  o: { repsMin?: number; repsMax?: number },
): VersionPlanExercise {
  return {
    exerciseId: id,
    exerciseName: name,
    position,
    sets: Math.max(1, Math.round(sets)),
    repsMin: o.repsMin ?? null,
    repsMax: o.repsMax ?? null,
    rir: null,
    rpe: null,
    tempo: null,
    restSeconds: null,
    rirMin: null,
    rirMax: null,
    restMin: null,
    restMax: null,
    notes: null,
  };
}

/** La foto de la rutina como la lee el validador, con las etiquetas v2. */
export function snapshotForCheck(
  snap: PlanSnapshot,
  catalog: ReadonlyMap<string, CatalogExercise>,
): RoutineDayInput[] {
  return snap.days.map((d) => ({
    name: d.name ?? `Día ${d.dayIndex + 1}`,
    exercises: d.exercises.map((e) => {
      const c = catalog.get(e.exerciseId);
      return {
        name: e.exerciseName,
        // El «porqué» del ejercicio se guarda en sus notas (RUT-PORQUE-01).
        why: e.notes ?? undefined,
        fn: null,
        profile: c?.profile ?? null,
        sets: e.sets ?? 0,
        restSeconds: e.restMin ?? e.restSeconds ?? null,
        family: c?.family ?? null,
        kind: c?.kind ?? null,
        primaryGroup: c?.primaryGroup ?? null,
        groups: c?.groups ?? null,
        equipment: c?.equipment ?? null,
        jointLoad: c?.jointLoad ?? null,
        prescription: {
          repsMin: e.repsMin,
          repsMax: e.repsMax,
          rirMin: e.rirMin ?? e.rir,
          rirMax: e.rirMax ?? e.rir,
          restMin: e.restMin ?? e.restSeconds,
          restMax: e.restMax ?? e.restSeconds,
        },
      };
    }),
  }));
}

/**
 * El cambio entero: aplica, compara y valida. `guardarrail` = choca con un
 * límite duro y no se puede confirmar; `fuera` = falla la lista del método
 * pero se puede aplicar, marcado.
 */
export function evaluateRoutineEdit(input: {
  before: PlanSnapshot;
  ops: RoutineOp[];
  catalog: ReadonlyMap<string, CatalogExercise>;
  person?: LimitPerson | null;
  options?: CheckOptions;
}): RoutineEditResult {
  const { after, errors } = applyRoutineOps(
    input.before,
    input.ops,
    input.catalog,
  );
  const daysBefore = snapshotForCheck(input.before, input.catalog);
  const daysAfter = snapshotForCheck(after, input.catalog);
  const vb = routineVolume(daysBefore).week;
  const va = routineVolume(daysAfter).week;
  const volume = [...new Set([...Object.keys(vb), ...Object.keys(va)])]
    .map((group) => ({
      group,
      before: round1(vb[group] ?? 0),
      after: round1(va[group] ?? 0),
    }))
    .filter((v) => v.before !== v.after)
    .sort((a, b) => a.group.localeCompare(b.group));
  const checks = checkRoutine(daysAfter, {
    ...input.options,
    // Los días de la semana de la rutina vieja ya no aplican si cambió el número.
    weekdays:
      input.options?.weekdays?.length === daysAfter.length
        ? input.options.weekdays
        : undefined,
  });
  const violations = validateHardLimits({
    person: input.person ?? EMPTY_PERSON,
    training: trainingCandidate(daysAfter),
  }).violations;
  const blocking = violations.some((v) => v.blocking);
  // «Fuera» solo si el cambio rompe algo que antes cumplía: no se culpa al
  // cambio de lo que la rutina ya traía.
  const failedBefore = new Set(
    checkRoutine(daysBefore, input.options)
      .filter((c) => !c.ok)
      .map((c) => c.id),
  );
  // RUT-VOL-01: 2 series de base, 3 como variante; más de 3 sale del
  // método. Solo cuenta lo que el cambio subió o agregó.
  const maxSets = reglas.valores.series_por_ejercicio.max;
  const setsBefore = new Map(
    input.before.days.flatMap((d) =>
      d.exercises.map((e) => [`${d.dayIndex}:${e.exerciseId}`, e.sets ?? 0]),
    ),
  );
  const methodNotes = after.days.flatMap((d) =>
    d.exercises
      .filter(
        (e) =>
          (e.sets ?? 0) > maxSets &&
          (e.sets ?? 0) >
            (setsBefore.get(`${d.dayIndex}:${e.exerciseId}`) ?? 0),
      )
      .map((e) => ({
        rule: "RUT-VOL-01" as const,
        text: `${e.exerciseName} (${d.name ?? `día ${d.dayIndex + 1}`}) queda con ${e.sets} series: el método usa ${reglas.valores.series_por_ejercicio.base} de base y ${maxSets} como mucho por ejercicio.`,
        alternative: `Déjalo en ${maxSets} y, si ese músculo necesita más volumen, agrega otro ejercicio para él.`,
      })),
  );
  const newlyFailed =
    methodNotes.length > 0 ||
    checks.some((c) => !c.ok && !failedBefore.has(c.id));
  return {
    after,
    diff: diffPlanSnapshots(input.before, after),
    volume,
    daysBefore: input.before.days.length,
    daysAfter: after.days.length,
    checks,
    violations,
    methodNotes,
    level: blocking ? "guardarrail" : newlyFailed ? "fuera" : "metodo",
    errors,
  };
}
