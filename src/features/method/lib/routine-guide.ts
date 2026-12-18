/**
 * Guía en vivo de una rutina (entreno-mejoras, mejoras 2 y 4): las series
 * semanales de cada músculo contra su meta (§5.2), lo que queda sin cubrir
 * (§5.3), los minutos de cada sesión y la lista de control de la §5.7. No
 * bloquea nada: orienta mientras la persona arma o cambia su rutina.
 *
 * Puro. Los números salen de `reglas.json` (por `checkRoutine`,
 * `routineVolume`, `sessionMinutes` y `volumeTargets`); aquí solo se ordenan
 * y se comparan.
 */
import reglas from "../reglas.json";
import {
  checkRoutine,
  routineVolume,
  sessionMinutes,
  type CheckOptions,
  type RoutineCheck,
  type RoutineDayInput,
} from "./routine";
import {
  GROUP_LABEL,
  TARGET_GROUPS,
  type VolumeGroup,
} from "./routine-actions";
import type { VolumeTarget } from "./routine-engine";

const V = reglas.valores;

/**
 * - `sin`: ninguna serie en la semana (y la semana lo pide).
 * - `bajo`: por debajo de la meta de la §5.2.
 * - `ok`: entre la meta y el alto del rango.
 * - `alto`: sobre el alto del rango de su experiencia.
 * - `tope`: sobre el máximo prudente (RUT-VOLMAX-01).
 */
export type GroupStatus = "sin" | "bajo" | "ok" | "alto" | "tope";

export type GuideGroup = {
  group: string;
  label: string;
  /** Series semanales efectivas (1 directa, 0,5 indirecta). */
  sets: number;
  /** Meta de la §5.2 (null: grupos sin meta de series, como abdomen). */
  target: number | null;
  /** Alto del rango (con el extra de prioridad), nunca sobre el tope. */
  max: number | null;
  priority: boolean;
  status: GroupStatus;
  /** Días con trabajo directo de ese grupo. */
  days: number;
};

export type RoutineGuide = {
  groups: GuideGroup[];
  /** Minutos estimados de cada sesión (§5.2: ~3,5 por serie de compuesto, ~2,5 de aislado). */
  minutes: number[];
  maxMinutes: number;
  totalSets: number;
  /** Grupos con meta (o que la semana pide) sin ninguna serie. */
  uncovered: string[];
  /** La lista de control de la §5.7. */
  checks: RoutineCheck[];
  /** Los que más y menos carga llevan frente a su meta. */
  emphasis: { more: string[]; less: string[] };
};

/** Grupos sin meta de series que la semana igual tiene que cubrir (§5.3). */
const COVER_ONLY = ["pantorrilla", "abdomen"] as const;

const round1 = (x: number) => Math.round(x * 10) / 10;
const labelOf = (g: string) => GROUP_LABEL[g as VolumeGroup] ?? g;

export function statusOf(
  sets: number,
  target: number | null,
  max: number | null,
  mustCover: boolean,
): GroupStatus {
  if (sets <= 0) return target !== null || mustCover ? "sin" : "ok";
  if (sets > V.series_semanales_max_prudente) return "tope";
  if (max !== null && sets > max) return "alto";
  if (target !== null && sets < target) return "bajo";
  return "ok";
}

export function routineGuide(
  days: RoutineDayInput[],
  ctx: {
    targets: Partial<Record<string, VolumeTarget>>;
    maxMinutes: number;
    options?: CheckOptions;
  },
): RoutineGuide {
  const { week, sessions } = routineVolume(days);
  const groupsSeen = new Set<string>([
    ...TARGET_GROUPS,
    ...COVER_ONLY,
    ...Object.keys(ctx.targets),
    ...Object.keys(week).filter((g) => week[g]! > 0),
  ]);
  const groups: GuideGroup[] = [...groupsSeen].map((g) => {
    const t = ctx.targets[g];
    const sets = round1(week[g] ?? 0);
    const mustCover = (COVER_ONLY as readonly string[]).includes(g);
    return {
      group: g,
      label: labelOf(g),
      sets,
      target: t?.target ?? null,
      max: t?.max ?? null,
      priority: t?.priority ?? false,
      status: statusOf(sets, t?.target ?? null, t?.max ?? null, mustCover),
      days: sessions.filter((s) => (s[g] ?? 0) > 0).length,
    };
  });
  // Primero los que tienen meta, en el orden de la §5.2; después el resto.
  const order = (g: GuideGroup) => {
    const i = (TARGET_GROUPS as readonly string[]).indexOf(g.group);
    if (i >= 0) return i;
    const j = (COVER_ONLY as readonly string[]).indexOf(g.group);
    return j >= 0 ? TARGET_GROUPS.length + j : 100;
  };
  groups.sort((a, b) => order(a) - order(b) || a.label.localeCompare(b.label));

  const volume = Object.fromEntries(
    Object.entries(ctx.targets).flatMap(([g, t]) =>
      t ? [[g, { min: t.target, max: t.max }]] : [],
    ),
  );
  // Con pocos días el método no exige frecuencia ni cobertura completa
  // (frecuencia_no_aplica_hasta_dias): se dice, para que un ✓ con «Falta…»
  // no confunda.
  const exempt = days.length <= V.frecuencia_no_aplica_hasta_dias;
  const checks = (
    days.length
      ? checkRoutine(days, {
          ...ctx.options,
          maxMinutes: ctx.maxMinutes,
          volume,
        })
      : []
  ).map((c) =>
    exempt &&
    c.ok &&
    (c.id === "RUT-FREC-01" || c.id === "RUT-COBERTURA-01") &&
    /Falta|Solo 1 vez/.test(c.detail)
      ? {
          ...c,
          detail: `Con ${days.length} días no se exige. Como referencia: ${c.detail.charAt(0).toLowerCase()}${c.detail.slice(1)}`,
        }
      : c,
  );

  // Énfasis: series frente a su meta. Solo se nombra lo que se aparta.
  const ranked = groups
    .filter((g) => g.target)
    .map((g) => ({ g, r: g.sets / g.target! }))
    .sort((a, b) => b.r - a.r);
  const more = ranked
    .filter(({ g }) => g.status === "alto" || g.status === "tope" || g.priority)
    .filter(({ g }) => g.sets > 0)
    .slice(0, 3)
    .map(({ g }) => g.label);
  const less = ranked
    .filter(({ g }) => g.status === "bajo" || g.status === "sin")
    .reverse()
    .slice(0, 3)
    .map(({ g }) => g.label);

  return {
    groups,
    minutes: days.map(sessionMinutes),
    maxMinutes: ctx.maxMinutes,
    totalSets: days.reduce(
      (t, d) => t + d.exercises.reduce((s, e) => s + (e.sets || 0), 0),
      0,
    ),
    uncovered: groups.filter((g) => g.status === "sin").map((g) => g.label),
    checks,
    emphasis: { more, less },
  };
}

export type VolumeChange = {
  group: string;
  label: string;
  before: number;
  after: number;
  target: number | null;
  max: number | null;
  status: GroupStatus;
};

/**
 * Lo que cambia de una rutina a otra (un ejercicio por otro, quizá de otro
 * músculo): las series por grupo que se mueven y los avisos de lo que queda
 * bajo o pasa el tope por el cambio. Lo que ya estaba igual no se culpa al
 * cambio.
 */
export function compareGuides(
  before: RoutineGuide,
  after: RoutineGuide,
): { changes: VolumeChange[]; warnings: string[]; minutes: number[][] } {
  const prev = new Map(before.groups.map((g) => [g.group, g]));
  const changes: VolumeChange[] = after.groups.flatMap((g) => {
    const b = prev.get(g.group)?.sets ?? 0;
    return b === g.sets
      ? []
      : [
          {
            group: g.group,
            label: g.label,
            before: b,
            after: g.sets,
            target: g.target,
            max: g.max,
            status: g.status,
          },
        ];
  });
  const warnings: string[] = [];
  const minFreq = V.frecuencia_min_por_musculo;
  for (const g of after.groups) {
    const b = prev.get(g.group);
    // Avisa de lo que el cambio empeora: subir series en un músculo que
    // sigue bajo no es un aviso, es avanzar.
    const changed = b?.status !== g.status;
    const down = g.sets < (b?.sets ?? 0);
    const worse =
      changed && (g.status === "sin" || g.status === "bajo" ? down : true);
    const sets = `${g.sets.toLocaleString("es-CR")} ${g.sets === 1 ? "serie" : "series"}`;
    if (worse && g.status === "sin")
      warnings.push(
        `${cap(g.label)} se queda sin series esta semana: la lista del método pide cubrirlo.`,
      );
    else if (worse && g.status === "bajo")
      warnings.push(
        `${cap(g.label)} queda bajo: ${sets} de ${g.target} de meta.`,
      );
    else if (worse && g.status === "tope")
      warnings.push(
        `${cap(g.label)} pasa el tope prudente: ${sets} (máximo ${V.series_semanales_max_prudente}).`,
      );
    else if (worse && g.status === "alto")
      warnings.push(
        `${cap(g.label)} sube sobre su rango: ${sets} (hasta ${g.max}).`,
      );
    if (
      g.target !== null &&
      g.days > 0 &&
      g.days < minFreq &&
      (b?.days ?? 0) >= minFreq
    )
      warnings.push(
        `${cap(g.label)} queda solo ${g.days} vez por semana (el método pide al menos ${minFreq}).`,
      );
  }
  return {
    changes,
    warnings,
    minutes: after.minutes.map((m, i) => [before.minutes[i] ?? 0, m]),
  };
}

const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
