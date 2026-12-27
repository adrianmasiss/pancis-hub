/**
 * Los 6 usuarios de ejemplo de la especificación §13.2, por el mismo camino
 * que la app: respuestas del cuestionario → `phaseAnswers` → metas
 * (`calculateMethodTargets`) → dieta sin IA (`pickDietTemplate` +
 * `dietFromTemplate`, el respaldo que también corre cuando la IA falla) →
 * rutina (`buildRoutine` con el catálogo real) → lista 5.7 y tabla 9.1.
 *
 * Las afirmaciones son las de la columna «Lo que el plan debe mostrar».
 * Con `REPORTE=1` imprime cada plan para la revisión humana (§13.2).
 */
import { describe, expect, it } from "vitest";
import {
  calculateMethodTargets,
  type MethodTargets,
  type MethodTargetsInput,
} from "./targets";
import { phaseAnswers, type MethodProfile } from "./profile";
import { safetyStatus } from "./safety";
import {
  dietFromTemplate,
  excludedFoods,
  isVegetarian,
  pickDietTemplate,
  planMacros,
  validatePlan,
  describeItem,
  type DietPlan,
  type DietTargets,
} from "./diet";
import { FOOD_BY_SLUG } from "./foods";
import {
  buildRoutine,
  fiveDaySuggestion,
  injuredJoints,
  routineForCheck,
  slotIsCompound,
  type EngineInput,
  type EngineRoutine,
} from "./routine-engine";
import { checkRoutine, weeklyPlan } from "./routine";
import { ACTION } from "./routine-actions";
import { routineExperience } from "./experience";
import { machineItemIds, presetItems, expandInventory } from "./equipment";
import {
  autoSportAdjustment,
  scheduledSport,
  sportWeekdayIndexes,
} from "./sport-days";
import { applyDayAdjustment } from "./day-adjustments";
import {
  loadCatalogV2,
  loadEquipmentGroups,
} from "./catalog-fixture.test-helper";

/** Fuera de la ventana del diet break de diciembre (la fecha no decide aquí). */
const MARZO = new Date("2027-03-10T12:00:00");
const catalog = loadCatalogV2();
const equipment = [...loadEquipmentGroups()].map(([id, group_id]) => ({
  id,
  group_id,
}));
const GYM = presetItems("gimnasio_completo", equipment);
const HOME = presetItems("casa_mancuernas", equipment);

type Ejemplo = {
  n: number;
  sex: "masculino" | "femenino";
  weightKg: number;
  heightCm: number;
  ageYears: number;
  bodyFatPct: number;
  primaryGoal: MethodTargetsInput["primaryGoal"];
  profile: MethodProfile;
  /** Valores de `dietary_preferences` (etiquetas de la pregunta 17). */
  preferences: string[];
  days: number;
  minutes: number;
  inventory: readonly string[];
  seed: string;
  sport?: "ninguno" | "deporte";
};

const comun = {
  formatVersion: 2 as const,
  safety: { s1: false, s2: false, s3: false, s4: false, s5: false, s6: false },
  injuryZones: [],
  stepsCommitment: true,
  sleepHours: 7.5,
  stress: "medio" as const,
};

const EJEMPLOS: Ejemplo[] = [
  {
    n: 1,
    sex: "masculino",
    weightKg: 80,
    heightCm: 178,
    ageYears: 30,
    bodyFatPct: 20,
    primaryGoal: "recomposicion",
    profile: {
      ...comun,
      goal: "recomposicion",
      experience: "2_5_anos",
      priorities: ["espalda", "brazos"],
      location: "gimnasio",
    },
    preferences: ["Sin cerdo", "Sin mariscos"],
    days: 4,
    minutes: 60,
    inventory: GYM,
    seed: "usuario-ejemplo-1",
  },
  {
    n: 2,
    sex: "masculino",
    weightKg: 80,
    heightCm: 178,
    ageYears: 30,
    bodyFatPct: 20,
    primaryGoal: "recomposicion",
    profile: {
      ...comun,
      goal: "recomposicion",
      experience: "2_5_anos",
      priorities: ["espalda", "brazos"],
      location: "gimnasio",
    },
    preferences: ["Sin cerdo", "Sin mariscos"],
    days: 4,
    minutes: 60,
    inventory: GYM,
    seed: "usuario-ejemplo-2",
  },
  {
    n: 3,
    sex: "femenino",
    weightKg: 62,
    heightCm: 163,
    ageYears: 27,
    bodyFatPct: 26,
    primaryGoal: "perdida_grasa",
    profile: {
      ...comun,
      goal: "perder_grasa",
      experience: "menos_6_meses",
      priorities: ["gluteo", "pierna"],
      location: "casa",
    },
    preferences: [],
    days: 3,
    minutes: 60,
    inventory: HOME,
    seed: "usuario-ejemplo-3",
  },
  {
    n: 4,
    sex: "masculino",
    weightKg: 95,
    heightCm: 178,
    ageYears: 38,
    bodyFatPct: 28,
    primaryGoal: "ganancia_muscular",
    profile: {
      ...comun,
      goal: "ganar_musculo",
      experience: "6_24_meses",
      priorities: [],
      location: "gimnasio",
      sleepHours: 5.5,
    },
    preferences: [],
    days: 5,
    minutes: 45,
    inventory: GYM,
    seed: "usuario-ejemplo-4",
  },
  {
    n: 5,
    sex: "masculino",
    weightKg: 72,
    heightCm: 175,
    ageYears: 25,
    bodyFatPct: 12,
    primaryGoal: "ganancia_muscular",
    profile: {
      ...comun,
      goal: "ganar_musculo",
      experience: "2_5_anos",
      priorities: [],
      location: "gimnasio",
      sport: "deporte",
      sportDetail: "fútbol",
      sportDaysPerWeek: 2,
      sportMinutes: 90,
      sportIntensity: "alta",
    },
    preferences: [],
    days: 5,
    minutes: 60,
    inventory: GYM,
    seed: "usuario-ejemplo-5",
    sport: "deporte",
  },
  {
    n: 6,
    sex: "femenino",
    weightKg: 68,
    heightCm: 165,
    ageYears: 34,
    bodyFatPct: 32,
    primaryGoal: "perdida_grasa",
    profile: {
      ...comun,
      goal: "perder_grasa",
      experience: "6_24_meses",
      priorities: [],
      location: "gimnasio",
      safety: { ...comun.safety, s6: true },
    },
    preferences: [],
    days: 3,
    minutes: 60,
    inventory: GYM,
    seed: "usuario-ejemplo-6",
  },
];

type Resultado = {
  e: Ejemplo;
  t: MethodTargets;
  diet: DietPlan;
  dietTargets: DietTargets;
  template: string;
  excluded: Set<string>;
  routine: EngineRoutine;
  input: EngineInput;
  failed5_7: string[];
};

function generar(e: Ejemplo): Resultado {
  const t = calculateMethodTargets({
    biologicalSex: e.sex,
    weightKg: e.weightKg,
    heightCm: e.heightCm,
    ageYears: e.ageYears,
    activityLevel: "moderado",
    dailySteps: 10000,
    trainingDaysPerWeek: e.days,
    primaryGoal: e.primaryGoal,
    bodyFatPercentage: e.bodyFatPct,
    answers: phaseAnswers(e.profile, MARZO),
    today: MARZO,
  });
  const excluded = excludedFoods(e.preferences);
  const dietTargets: DietTargets = {
    calories: t.calories,
    proteinG: t.proteinG,
    fatG: t.fatG,
    carbohydrateG: t.carbohydrateG,
    weightKg: e.weightKg,
  };
  const { template } = pickDietTemplate({
    phase: t.decision.phase,
    aggressive: false,
    calories: t.calories,
    vegetarian: isVegetarian(e.preferences),
  });
  const diet = dietFromTemplate(template, dietTargets, excluded);
  const input: EngineInput = {
    seed: e.seed,
    daysPerWeek: e.days,
    sessionMinutes: e.minutes,
    experience: routineExperience(e.profile.experience, undefined),
    goal: e.profile.goal,
    priorities: e.profile.priorities ?? [],
    injuryZones: e.profile.injuryZones ?? [],
    inventory: e.inventory,
    machineItems: machineItemIds(equipment),
    sleepHours: e.profile.sleepHours,
    stress: e.profile.stress,
    phase: t.decision.phase,
    sportDays: scheduledSport({ ...e.profile, sessionMinutes: e.minutes })
      ?.weekdays,
  };
  const routine = buildRoutine(input, catalog);
  const legPriority = input.priorities.some(
    (p) => p === "pierna" || p === "gluteo",
  );
  const failed5_7 = checkRoutine(routineForCheck(routine), {
    maxMinutes: input.sessionMinutes,
    weekdays: routine.days.map((d) => d.weekday),
    volume: routine.volume,
    inventory: input.inventory,
    injuredJoints: injuredJoints(input.injuryZones),
    unavailable: routine.unavailable,
    shortByTime: routine.shortByTime,
    legPriority,
    priorities: input.priorities,
    sportWeekdays: sportWeekdayIndexes({
      ...e.profile,
      sessionMinutes: e.minutes,
    }),
    week: weeklyPlan({
      dayNames: routine.days.map((d) => d.name),
      phase: t.decision.phase,
      sport: e.sport ?? "ninguno",
      weekdays: routine.days.map((d) => d.weekday),
      legPriority,
      sportDays: e.profile.sportDaysPerWeek,
      sportWeekdays: sportWeekdayIndexes({
        ...e.profile,
        sessionMinutes: e.minutes,
      }),
    }),
  })
    .filter((c) => !c.ok)
    .map((c) => `${c.id}: ${c.detail}`);
  return {
    e,
    t,
    diet,
    dietTargets,
    template: template.id,
    excluded,
    routine,
    input,
    failed5_7,
  };
}

const R = new Map(EJEMPLOS.map((e) => [e.n, generar(e)]));
const r = (n: number) => R.get(n)!;

function reporte(x: Resultado): string {
  const tot = planMacros(x.diet);
  const lines = [
    `── Usuario ${x.e.n} ──────────────────────────────`,
    `Fase: ${x.t.decision.phase} (${x.t.decision.kcalOffset >= 0 ? "+" : ""}${x.t.decision.kcalOffset} kcal) — ${x.t.decision.reason}`,
    `Mantenimiento ${x.t.maintenanceKcal} · objetivo ${x.t.calories} kcal · P ${x.t.proteinG} g (${(x.t.proteinG / x.e.weightKg).toFixed(2)} g/kg) · C ${x.t.carbohydrateG} · G ${x.t.fatG}`,
    `Avisos: ${x.t.warnings.map((w) => `[${w.rule}] ${w.text}`).join(" | ") || "—"}`,
    `Notas: ${x.t.decision.notes.join(" | ") || "—"}`,
    `Dieta ${x.template}: ${tot.kcal.toFixed(0)} kcal, P ${tot.p.toFixed(0)}, C ${tot.c.toFixed(0)}, G ${tot.f.toFixed(0)}`,
    ...x.diet.meals.map(
      (m) => `  ${m.name}: ${m.items.map(describeItem).join(", ")}`,
    ),
    `Control dieta: ${
      validatePlan(x.diet, x.dietTargets, x.excluded)
        .filter((c) => !c.ok || process.env.REPORTE === "2")
        .map((c) => `${c.id} ${c.detail}`)
        .join(" | ") || "todo ok"
    }`,
    `Excluidos: ${[...x.excluded].join(", ") || "—"}`,
    `Rutina: ${x.routine.split.label} (${x.routine.split.styleRef}) — ${x.routine.split.why}`,
    ...x.routine.days.map(
      (d) =>
        `  ${d.name} (${d.minutes} min): ${d.slots
          .map(
            (s) =>
              `${s.exercise.name} ${s.sets}×${s.repsMin}-${s.repsMax} RIR ${s.rirMin}-${s.rirMax}`,
          )
          .join("; ")}`,
    ),
    `Volumen: ${Object.entries(x.routine.volume)
      .map(([g, v]) => `${g} ${v!.sets.toFixed(1)}`)
      .join(", ")}`,
    `Avisos rutina: ${x.routine.warnings.join(" | ") || "—"}`,
    `Notas rutina: ${x.routine.notes.join(" | ") || "—"}`,
    `Lista 5.7 con fallos: ${x.failed5_7.join(" | ") || "ninguno"}`,
  ];
  return lines.join("\n");
}

if (process.env.REPORTE) for (const x of R.values()) console.log(reporte(x));

const ids = (x: Resultado) =>
  x.routine.days.flatMap((d) => d.slots.map((s) => s.exercise.id));
const slots = (x: Resultado) => x.routine.days.flatMap((d) => d.slots);
const offsetPct = (x: Resultado) =>
  x.t.decision.kcalOffset / x.t.maintenanceKcal;

describe("usuarios de ejemplo de la §13.2", () => {
  it("todos: rutina con la lista 5.7, metas con la tabla 9.1 y dieta con su lista de control", () => {
    for (const x of R.values()) {
      expect(x.failed5_7, `usuario ${x.e.n}`).toEqual([]);
      expect(x.t.hardLimits.ok, `usuario ${x.e.n}`).toBe(true);
      expect(
        validatePlan(x.diet, x.dietTargets, x.excluded).filter((c) => !c.ok),
        `usuario ${x.e.n}`,
      ).toEqual([]);
      // Solo equipo que tiene (también lo revisa la 5.7).
      const have = new Set(expandInventory(x.e.inventory));
      for (const s of slots(x))
        for (const item of s.exercise.equipment)
          expect(have.has(item), `${s.exercise.name} (usuario ${x.e.n})`).toBe(
            true,
          );
    }
  });

  it("1 · recomposición con 20 %: déficit ~−500, proteína ~1,8 g/kg (antes 2,0), Upper/Lower con espalda y brazos, sin mariscos", () => {
    const x = r(1);
    expect(x.t.decision.phase).toBe("deficit_moderado");
    expect(x.t.decision.kcalOffset).toBe(-500);
    expect(x.t.proteinG / x.e.weightKg).toBeCloseTo(1.8, 1);
    expect(x.routine.split.id).toBe("ul4");
    expect(x.routine.split.styleRef).toBe("R3");
    // Más volumen de espalda y brazos que la misma persona sin prioridades.
    const plain = generar({
      ...x.e,
      profile: { ...x.e.profile, priorities: [] },
    });
    for (const g of ["espalda", "biceps", "triceps"] as const)
      expect(x.routine.volume[g]!.sets).toBeGreaterThan(
        plain.routine.volume[g]!.sets,
      );
    // No hay cerdo en los alimentos del método; los mariscos salen.
    expect(x.excluded.has("camarones")).toBe(true);
    const slugs = x.diet.meals.flatMap((m) => m.items.map((i) => i.slug));
    expect(slugs).not.toContain("camarones");
    expect(
      slugs.some((sl) =>
        /cerdo/.test(FOOD_BY_SLUG.get(sl)!.name.toLowerCase()),
      ),
    ).toBe(false);
  });

  it("2 · mismo perfil, otra semilla: mismas cifras, misma estructura, ≥25 % de ejercicios distintos", () => {
    const [a, b] = [r(1), r(2)];
    expect(b.t.calories).toBe(a.t.calories);
    expect([b.t.proteinG, b.t.carbohydrateG, b.t.fatG]).toEqual([
      a.t.proteinG,
      a.t.carbohydrateG,
      a.t.fatG,
    ]);
    expect(b.routine.split.id).toBe(a.routine.split.id);
    expect(b.routine.days.map((d) => d.name)).toEqual(
      a.routine.days.map((d) => d.name),
    );
    const shared = ids(b).filter((id) => ids(a).includes(id)).length;
    expect(1 - shared / ids(b).length).toBeGreaterThanOrEqual(0.25);
    // Y la misma semilla repite el plan (reproducible).
    expect(ids(generar(a.e))).toEqual(ids(a));
  });

  it("3 · principiante en casa, glúteo y pierna: déficit, full body 3 días, 8–12 y RIR 2–3, glúteo medio y aductores", () => {
    const x = r(3);
    expect(x.t.decision.phase).toBe("deficit_moderado");
    expect(x.routine.split.id).toBe("fb3");
    for (const s of slots(x).filter((s) =>
      slotIsCompound(ACTION[s.action], s.exercise),
    )) {
      expect([s.repsMin, s.repsMax], s.exercise.name + " " + s.action).toEqual([
        8, 12,
      ]);
      expect([s.rirMin, s.rirMax]).toEqual([2, 3]);
    }
    for (const s of slots(x)) expect(s.rirMin).toBeGreaterThanOrEqual(2);
    const actions = new Set(slots(x).map((s) => s.action));
    expect(actions.has("abduccion_cadera")).toBe(true);
    expect(actions.has("aduccion_cadera")).toBe(true);
    // Sin máquinas ni barra: solo lo de casa.
    for (const s of slots(x))
      expect(
        s.exercise.equipment.some((i) =>
          /maquina|polea|barra_olimpica|smith/.test(i),
        ),
      ).toBe(false);
  });

  it("4 · 28 % queriendo músculo, 5 días y 5,5 h de sueño: explica el déficit, sugiere 4 días y, con 5, volumen conservador", () => {
    const x = r(4);
    expect(x.t.decision.phase).toBe("deficit_moderado");
    expect(x.t.decision.notes.join(" ")).toMatch(/ganar músculo/);
    expect(fiveDaySuggestion(x.input)).toMatch(/duermes menos de 6 h.*4 días/);
    expect(x.routine.warnings.join(" ")).toMatch(/4 días/);
    expect(x.routine.days).toHaveLength(5);
    const rested = generar({
      ...x.e,
      profile: { ...x.e.profile, sleepHours: 8 },
    });
    const total = (y: Resultado) =>
      Object.values(y.routine.volume).reduce((t, v) => t + (v?.min ?? 0), 0);
    expect(total(x)).toBeLessThan(total(rested));
  });

  it("5 · 12 % con DEXA y fútbol: crecimiento limpio (+5–10 %) y UL + PPL", () => {
    const x = r(5);
    // Con un % estimado cerca del umbral, el método elige la fase prudente (BIA-01).
    expect(x.t.decision.phase).toBe("recomposicion");
    const dexa = generar({
      ...x.e,
      profile: { ...x.e.profile, bodyFatMethod: "dexa" },
    });
    expect(dexa.t.decision.phase).toBe("crecimiento_limpio");
    expect(offsetPct(dexa)).toBeGreaterThanOrEqual(0.05);
    expect(offsetPct(dexa)).toBeLessThanOrEqual(0.1);
    expect(x.routine.split.id).toBe("ul_ppl5");
    expect(dexa.failed5_7).toEqual([]);
  });

  // D-P9-06: con sus días de fútbol (martes y sábado), esos días suman el
  // «deporte extra» solo y no va pierna pesada el día antes. El volumen de
  // pierna no baja: no hay cifra con fuente para bajarlo.
  it("5 · días de fútbol: calorías extra en esos días y sin pierna pesada el día antes", () => {
    const x = r(5);
    const conDias = generar({
      ...x.e,
      profile: { ...x.e.profile, sportWeekdays: ["mar", "sab"] },
    });
    // Sin días se queda el factor híbrido; con días, el deporte va aparte.
    expect(x.t.activityFactor).toBeGreaterThan(conDias.t.activityFactor);
    const sport = { ...conDias.e.profile, sessionMinutes: conDias.e.minutes };
    const martes = autoSportAdjustment(sport, "2027-03-09");
    const miercoles = autoSportAdjustment(sport, "2027-03-10");
    expect(martes?.extraMet).toBe("futbol_casual");
    expect(miercoles).toBeNull();
    const base = {
      calories: conDias.t.calories,
      proteinG: conDias.t.proteinG,
      carbohydrateG: conDias.t.carbohydrateG,
      fatG: conDias.t.fatG,
    };
    const dia = applyDayAdjustment(base, martes, conDias.e.weightKg);
    expect(dia.targets.calories).toBeGreaterThan(base.calories);
    expect(
      applyDayAdjustment(base, miercoles, conDias.e.weightKg).targets,
    ).toEqual(base);
    // Rutina: sin pierna pesada lunes ni viernes, el mismo volumen de pierna.
    expect(conDias.failed5_7).toEqual([]);
    for (const g of ["cuadriceps", "isquios", "gluteos"] as const)
      expect(conDias.routine.volume[g]?.min).toBe(x.routine.volume[g]?.min);
  });

  it("6 · S6: sin déficit, ofrece el modo sin números y apoyo profesional; la rutina se genera normal", () => {
    const x = r(6);
    expect(x.t.decision.phase).toBe("mantenimiento");
    expect(x.t.decision.kcalOffset).toBe(0);
    expect(x.t.calories).toBe(x.t.maintenanceKcal);
    const notes = x.t.decision.notes.join(" ");
    expect(notes).toMatch(/modo sin números/);
    expect(notes).toMatch(/psicólogo o nutricionista/);
    expect(x.t.decision.reason).not.toMatch(/culpa|fallaste|debes/i);
    const st = safetyStatus(x.e.profile, "femenino");
    expect(st.offerNoNumbers).toBe(true);
    expect(st.noNumbers).toBe(true);
    expect(st.routineBlocked).toBe(false);
    expect(x.routine.days).toHaveLength(3);
  });
});
