/**
 * Pruebas del motor de rutina (especificación §13.1) con el catálogo real
 * etiquetado (las 1740 filas de la migración de etiquetas v2).
 */
import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  buildRoutine,
  injuredJoints,
  routineForCheck,
  slotIsCompound,
  type EngineInput,
  type EngineRoutine,
} from "./routine-engine";
import { ACTION } from "./routine-actions";
import { growthLevel } from "./adjust";
import { routineExperience } from "./experience";
import { PRIORITY_GROUPS } from "./profile";
import { volumeTargets } from "./routine-engine";
import { checkRoutine, weeklyPlan } from "./routine";
import {
  loadCatalogV2,
  loadEquipmentGroups,
} from "./catalog-fixture.test-helper";
import {
  expandInventory,
  machineItemIds,
  needsUnlistedBall,
  needsUnlistedBench,
  presetItems,
} from "./equipment";

const V = reglas.valores;
/** Criterio de aceptación de la especificación §13.1 (no es una regla del método). */
const MIN_DIFF_BETWEEN_USERS = 0.25;
const catalog = loadCatalogV2();
const equipment = [...loadEquipmentGroups()].map(([id, group_id]) => ({
  id,
  group_id,
}));
const GYM = presetItems("gimnasio_completo", equipment);
const HOME = presetItems("casa_mancuernas", equipment);
const BANDS = presetItems("peso_corporal_bandas", equipment);

const base: EngineInput = {
  seed: 918273,
  daysPerWeek: 4,
  sessionMinutes: 60,
  experience: "6_24_meses",
  priorities: [],
  injuryZones: [],
  inventory: GYM,
  machineItems: machineItemIds(equipment),
};

const build = (over: Partial<EngineInput> = {}) =>
  buildRoutine({ ...base, ...over }, catalog);

const ids = (r: EngineRoutine) =>
  r.days.flatMap((d) => d.slots.map((s) => s.exercise.id));

/** La lista 5.7 con todo lo que le pasa la generación real. */
function fullCheck(input: EngineInput, r: EngineRoutine) {
  const legPriority = input.priorities.some(
    (p) => p === "pierna" || p === "gluteo",
  );
  return checkRoutine(routineForCheck(r), {
    maxMinutes: input.sessionMinutes,
    weekdays: r.days.map((d) => d.weekday),
    volume: r.volume,
    inventory: input.inventory,
    injuredJoints: injuredJoints(input.injuryZones),
    unavailable: r.unavailable,
    shortByTime: r.shortByTime,
    legPriority,
    priorities: input.priorities,
    sportWeekdays: (input.sportDays ?? []).map((d) =>
      ["lun", "mar", "mie", "jue", "vie", "sab", "dom"].indexOf(d),
    ),
    week: weeklyPlan({
      dayNames: r.days.map((d) => d.name),
      phase: null,
      sport: "ninguno",
      weekdays: r.days.map((d) => d.weekday),
      legPriority,
    }),
  });
}
const failedIds = (input: EngineInput, r: EngineRoutine) =>
  fullCheck(input, r)
    .filter((c) => !c.ok)
    .map((c) => `${c.id}: ${c.detail}`);

describe("motor de rutina: reproducible y personal (§13.1)", () => {
  it("la misma persona recibe la misma rutina", () => {
    const a = build();
    const b = build();
    expect(ids(a)).toEqual(ids(b));
    expect(a.days.map((d) => d.weekday)).toEqual(b.days.map((d) => d.weekday));
  });

  it("dos personas parecidas reciben ≥25 % de ejercicios distintos y ambas cumplen 5.7", () => {
    const seeds = [11, 2024, 918273, 5550123, 31337, 77];
    for (let i = 0; i < seeds.length - 1; i++) {
      const a = build({ seed: seeds[i]! });
      const b = build({ seed: seeds[i + 1]! });
      const other = new Set(ids(b));
      const diff = ids(a).filter((x) => !other.has(x)).length / ids(a).length;
      expect(diff).toBeGreaterThanOrEqual(MIN_DIFF_BETWEEN_USERS);
      expect(failedIds({ ...base, seed: seeds[i]! }, a)).toEqual([]);
    }
  });

  it("la semilla no cambia el split ni el volumen, solo los ejercicios", () => {
    const a = build({ seed: 1 });
    const b = build({ seed: 2 });
    expect(a.split.id).toBe(b.split.id);
    expect(a.days.map((d) => d.slots.map((s) => s.action))).toEqual(
      b.days.map((d) => d.slots.map((s) => s.action)),
    );
  });
});

describe("motor de rutina: días, equipo y lesiones", () => {
  it.each([2, 3, 4, 5])(
    "%i días: arma esos días y cumple la lista 5.7",
    (n) => {
      const input = { ...base, daysPerWeek: n };
      const r = build({ daysPerWeek: n });
      expect(r.days).toHaveLength(n);
      expect(failedIds(input, r)).toEqual([]);
    },
  );

  it("en casa con mancuernas y bandas solo salen ejercicios posibles", () => {
    for (const seed of [1, 2, 3]) {
      const input = { ...base, seed, daysPerWeek: 3, inventory: HOME };
      const r = buildRoutine(input, catalog);
      const inv = new Set(HOME);
      for (const d of r.days)
        for (const s of d.slots)
          for (const e of [s.exercise, ...s.options])
            expect(e.equipment.every((x) => inv.has(x))).toBe(true);
      expect(failedIds(input, r)).toEqual([]);
    }
  });

  it("con una molestia, nada carga esa articulación con 3", () => {
    const input = { ...base, injuryZones: ["hombro", "rodilla"] as const };
    const r = buildRoutine(
      { ...input, injuryZones: [...input.injuryZones] },
      catalog,
    );
    for (const d of r.days)
      for (const s of d.slots) {
        expect(s.exercise.jointLoad.hombro ?? 0).toBeLessThan(3);
        expect(s.exercise.jointLoad.rodilla ?? 0).toBeLessThan(3);
      }
  });

  it("prescripción en rangos: descansos mínimos, sin tempo, fallo solo en máquinas y aislados", () => {
    for (const n of [3, 4, 5]) {
      const r = build({ daysPerWeek: n, experience: "2_5_anos" });
      for (const d of r.days)
        for (const s of d.slots) {
          const compound = slotIsCompound(ACTION[s.action], s.exercise);
          expect(s.restMin).toBeGreaterThanOrEqual(
            compound
              ? V.descanso_seg.minimo_compuesto
              : V.descanso_seg.minimo_aislado,
          );
          expect(s.restMax).toBeGreaterThanOrEqual(s.restMin);
          expect(s.rirMax).toBeGreaterThanOrEqual(s.rirMin);
          expect(s.repsMax).toBeGreaterThan(s.repsMin);
          expect("tempo" in s).toBe(false);
          if (s.rirMin === 0) expect(s.failureOk).toBe(true);
          if (s.failureOk && compound)
            expect(
              s.exercise.equipment.some((x) => base.machineItems.includes(x)),
            ).toBe(true);
        }
    }
  });

  it("las prioridades suben su volumen y nunca pasan el tope prudente", () => {
    const plain = build();
    const prio = build({ priorities: ["espalda", "gluteo"] });
    expect(prio.volume.espalda!.sets).toBeGreaterThan(
      plain.volume.espalda!.sets,
    );
    expect(prio.volume.gluteos!.sets).toBeGreaterThan(
      plain.volume.gluteos!.sets,
    );
    for (const v of Object.values(prio.volume))
      expect(v!.sets).toBeLessThanOrEqual(V.series_semanales_max_prudente);
  });

  // §5.3: «aductores y glúteo medio, si son prioridad». Antes el motor no
  // les abría hueco y la lista 5.7 fallaba siempre (RUT-COBERTURA-01).
  it.each([
    ["gimnasio", GYM, 3, "menos_6_meses", ["gluteo"]],
    ["gimnasio", GYM, 4, "2_5_anos", ["pierna"]],
    ["gimnasio", GYM, 5, "2_5_anos", ["gluteo", "pierna"]],
    ["casa", HOME, 3, "menos_6_meses", ["gluteo", "pierna"]],
    ["casa", HOME, 4, "6_24_meses", ["gluteo"]],
    ["bandas", BANDS, 3, "6_24_meses", ["pierna"]],
  ] as const)(
    "%s (%#): glúteo medio y aductores en la semana",
    (_, inventory, daysPerWeek, experience, priorities) => {
      for (const seed of [1, 2, 3]) {
        const input = {
          ...base,
          seed,
          inventory,
          daysPerWeek,
          experience,
          priorities,
        };
        const r = buildRoutine(input, catalog);
        const actions = new Set<string>(
          r.days.flatMap((d) => d.slots.map((s) => s.action)),
        );
        for (const a of ["abduccion_cadera", "aduccion_cadera"])
          if (!r.unavailable.includes(ACTION[a as keyof typeof ACTION].label))
            expect(actions.has(a), `${a} (semilla ${seed})`).toBe(true);
        // Con 5 días el split con énfasis se prueba aparte (D-P9-05).
        const failed = failedIds(input, r);
        if (daysPerWeek === 5)
          expect(failed.filter((f) => f.startsWith("RUT-COBERTURA"))).toEqual(
            [],
          );
        else expect(failed, `semilla ${seed}`).toEqual([]);
      }
    },
  );

  // D-P9-05 (resuelto): con 5 días y prioridades, ningún músculo con alta
  // carga dos días seguidos (§5.7), con cualquier prioridad o par de
  // prioridades, en casa o en el gimnasio, con los días por defecto o con
  // 5 días seguidos elegidos por la persona.
  const IDS = PRIORITY_GROUPS.map((g) => g.id);
  const PRIORITY_SETS = [
    ...IDS.map((a) => [a]),
    ...IDS.flatMap((a, i) => IDS.slice(i + 1).map((b) => [a, b])),
  ];
  it.each(PRIORITY_SETS.map((p) => [p.join(" y ")] as const))(
    "D-P9-05 · 5 días con prioridad %s: sin alta carga seguida",
    (label) => {
      const priorities = label.split(" y ") as EngineInput["priorities"];
      for (const inventory of [GYM, HOME])
        for (const trainingDays of [
          undefined,
          ["lun", "mar", "mie", "jue", "vie"] as const,
        ])
          for (const seed of [1, 2, 3]) {
            const input: EngineInput = {
              ...base,
              seed,
              daysPerWeek: 5,
              experience: "2_5_anos",
              priorities,
              inventory,
              trainingDays: trainingDays ? [...trainingDays] : undefined,
            };
            const r = buildRoutine(input, catalog);
            expect(r.split.id).toBe("ul_enfasis5");
            expect(
              failedIds(input, r).filter((f) => f.startsWith("RUT-CARGA")),
              `${label} · semilla ${seed} · ${trainingDays ? "lun–vie" : "por defecto"}`,
            ).toEqual([]);
          }
    },
  );

  // R3 (Plantillas): bíceps y tríceps 4 veces; R4: hombro y espalda 3–4.
  // La frecuencia de una prioridad no es un fallo de la lista 5.7.
  it.each([
    [["brazos"], "ul4"],
    [["espalda", "brazos"], "ul4"],
    [["hombros", "espalda"], "ul4"],
  ] as const)(
    "4 días con prioridad %j: la lista 5.7 no marca su frecuencia",
    (priorities, split) => {
      const input = { ...base, priorities };
      const r = build({ priorities });
      expect(r.split.id).toBe(split);
      expect(failedIds(input, r)).toEqual([]);
    },
  );

  it("los principiantes reciben ejercicios más estables que los avanzados", () => {
    const avg = (r: EngineRoutine) => {
      const xs = r.days.flatMap((d) =>
        d.slots.map((s) => s.exercise.stability ?? 5),
      );
      return xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    expect(
      avg(build({ experience: "menos_6_meses", daysPerWeek: 3 })),
    ).toBeGreaterThan(avg(build({ experience: "mas_5_anos", daysPerWeek: 3 })));
  });
});

// §13.1 · Sensibilidad: cambiar una respuesta importante cambia el plan en lo
// que corresponde, y solo en eso.
// D-P9-06: con días de deporte, sin pierna pesada el día antes; el volumen
// de pierna no baja (no hay cifra con fuente para bajarlo).
describe("motor de rutina: días de deporte (D-P9-06)", () => {
  const SPORT_SETS = [
    ["mie", "sab"],
    ["mar", "jue", "sab"],
    ["dom"],
    ["lun", "vie"],
  ] as const;
  it.each(
    [2, 3, 4, 5].flatMap((d) =>
      SPORT_SETS.map((s) => [d, s.join(",")] as const),
    ),
  )("%i días de pesas, deporte %s: sin pierna pesada el día antes", (n, s) => {
    const sportDays = s.split(",") as EngineInput["sportDays"];
    for (const priorities of [[], ["pierna"], ["espalda"]] as const)
      for (const seed of [1, 2]) {
        const input: EngineInput = {
          ...base,
          seed,
          daysPerWeek: n,
          experience: "2_5_anos",
          priorities: [...priorities],
          sportDays,
        };
        const r = buildRoutine(input, catalog);
        expect(
          failedIds(input, r).filter((f) => f.startsWith("RUT-DEPORTE")),
          `${priorities.join("+") || "sin prioridad"} · semilla ${seed}`,
        ).toEqual([]);
        // El volumen objetivo es el mismo que sin deporte.
        const plain = buildRoutine({ ...input, sportDays: undefined }, catalog);
        for (const g of ["cuadriceps", "isquios", "gluteos"] as const)
          expect(r.volume[g]?.min).toBe(plain.volume[g]?.min);
      }
  });

  it("la lista 5.7 marca la pierna pesada el día antes del deporte", () => {
    const input: EngineInput = { ...base, daysPerWeek: 4 };
    const r = buildRoutine(input, catalog);
    const legDay = r.days.find((d) => d.type === "lower")!;
    const checks = checkRoutine(routineForCheck(r), {
      weekdays: r.days.map((d) => d.weekday),
      sportWeekdays: [(legDay.weekday + 1) % 7],
    });
    expect(checks.find((c) => c.id === "RUT-DEPORTE-01")?.ok).toBe(false);
  });
});

describe("motor de rutina: sensibilidad (§13.1)", () => {
  const shape = (r: EngineRoutine) => ({
    split: r.split.id,
    days: r.days.map((d) => d.name),
    targets: Object.fromEntries(
      Object.entries(r.volume).map(([g, v]) => [g, v!.min]),
    ),
  });
  const plain = build();

  it("lesión de hombro: mismo split, días y volumen; cambian solo ejercicios que cargaban el hombro", () => {
    const hurt = build({ injuryZones: ["hombro"] });
    expect(shape(hurt)).toEqual(shape(plain));
    const [joint] = injuredJoints(["hombro"]);
    for (const s of hurt.days.flatMap((d) => d.slots))
      expect(s.exercise.jointLoad[joint!] ?? 0).toBeLessThan(3);
    // Lo que no cargaba el hombro con 3 puede quedarse; algo tiene que cambiar.
    expect(ids(hurt)).not.toEqual(ids(plain));
  });

  it("prioridad: sube el volumen de esos grupos y el split pasa a su plantilla; el resto no baja de su mínimo", () => {
    const prio = build({ priorities: ["hombros"] });
    expect(prio.split.styleRef).toBe("R4");
    expect(prio.volume.hombros!.min!).toBeGreaterThan(
      plain.volume.hombros!.min!,
    );
    for (const [g, v] of Object.entries(prio.volume))
      if (
        g !== "hombros" &&
        v?.min != null &&
        plain.volume[g as keyof typeof plain.volume]?.min != null
      )
        expect(v.min).toBeGreaterThanOrEqual(
          Math.min(
            plain.volume[g as keyof typeof plain.volume]!.min!,
            V.series_min_no_prioritario,
          ),
        );
  });

  it("equipo: de gimnasio a casa cambia los ejercicios, no el split ni el volumen objetivo", () => {
    const home = build({ inventory: HOME });
    expect(shape(home)).toEqual(shape(plain));
    expect(ids(home)).not.toEqual(ids(plain));
  });

  it("minutos: menos tiempo no cambia los días ni el volumen objetivo; las sesiones caben", () => {
    const short = build({ sessionMinutes: 45 });
    expect(short.split.id).toBe(plain.split.id);
    expect(shape(short).targets).toEqual(shape(plain).targets);
    for (const d of short.days)
      expect(d.minutes).toBeLessThanOrEqual(45 * (1 + V.sesion_tolerancia_pct));
  });
});

describe("motor de rutina: entradas extremas", () => {
  it.each([
    ["30 min", { sessionMinutes: 30 }],
    ["90 min", { sessionMinutes: 90 }],
    [
      "lesiones en todo",
      {
        injuryZones: [
          "hombro",
          "codo",
          "muneca",
          "espalda_baja",
          "rodilla",
          "cadera",
        ],
      },
    ],
    ["sin equipo", { inventory: [] as string[] }],
    [
      "solo bandas, 5 días, principiante",
      { inventory: BANDS, daysPerWeek: 5, experience: "menos_6_meses" },
    ],
  ] as [string, Partial<EngineInput>][])(
    "%s: no se rompe y no se pasa del tiempo",
    (_, over) => {
      const input = { ...base, ...over };
      const r = buildRoutine(input, catalog);
      expect(r.days.length).toBe(input.daysPerWeek);
      for (const d of r.days) {
        expect(d.slots.length).toBeGreaterThanOrEqual(2);
        expect(d.minutes).toBeLessThanOrEqual(
          input.sessionMinutes * (1 + V.sesion_tolerancia_pct),
        );
      }
      const hard = fullCheck(input, r).filter(
        (c) =>
          !c.ok &&
          [
            "RUT-EQUIPO-01",
            "RUT-LESION-01",
            "RUT-DURACION-01",
            "RUT-PORQUE-01",
            "RUT-REDUND-01",
          ].includes(c.id),
      );
      expect(hard).toEqual([]);
    },
  );
});

describe("pedidos del dueño (revisión del paso 5)", () => {
  const all = (r: EngineRoutine) =>
    r.days.flatMap((d) => d.slots.flatMap((s) => [s.exercise, ...s.options]));

  it("con molestia de rodilla no sale ningún ejercicio con carga 3 en rodilla", () => {
    for (const daysPerWeek of [2, 3, 4, 5])
      for (const seed of [1, 2, 3, 918273])
        for (const inventory of [GYM, HOME, BANDS]) {
          const r = build({
            seed,
            daysPerWeek,
            inventory,
            injuryZones: ["rodilla"],
          });
          for (const e of all(r))
            expect(e.jointLoad.rodilla ?? 0).toBeLessThan(3);
        }
  });

  it("con menos de 2 años no sale nada etiquetado como avanzado (ni sissy squat)", () => {
    for (const experience of ["menos_6_meses", "6_24_meses"] as const)
      for (const seed of [1, 2, 3, 20261214]) {
        const r = build({ seed, experience, daysPerWeek: 4 });
        for (const e of all(r)) {
          expect(e.difficulty).not.toBe("avanzado");
          expect(e.family).not.toBe("sissy_squat");
        }
      }
  });

  it("en casa con solo mancuernas y bandas, sin banco, nada pide banco", () => {
    const inventory = ["mancuernas", "bandas_elasticas", "minibandas"];
    for (const daysPerWeek of [2, 3, 4, 5])
      for (const seed of [1, 2, 3, 777]) {
        const r = build({
          seed,
          daysPerWeek,
          inventory,
          experience: "menos_6_meses",
        });
        for (const e of all(r)) {
          expect(e.equipment.some((x) => x.startsWith("banco"))).toBe(false);
          expect(e.equipment.every((x) => inventory.includes(x))).toBe(true);
        }
      }
  });

  it("el preajuste de casa con mancuernas ya no marca el banco", () => {
    expect(HOME).not.toContain("banco_ajustable");
    expect(HOME).not.toContain("banco_plano");
  });

  it("un banco ajustable sirve de banco plano", () => {
    expect(expandInventory(["banco_ajustable"])).toContain("banco_plano");
    expect(expandInventory(["banco_plano"])).not.toContain("banco_ajustable");
  });

  it("un ejercicio que dice banco y no lo pide solo vale si hay banco", () => {
    const e = {
      name: "Curl martillo en banco inclinado",
      equipment: ["mancuernas"],
    };
    expect(needsUnlistedBench(e, [])).toBe(true);
    expect(
      needsUnlistedBench(
        { ...e, equipment: ["mancuernas", "banco_ajustable"] },
        [],
      ),
    ).toBe(false);
    expect(
      needsUnlistedBench(
        { name: "Remo en banco con polea", equipment: ["polea_baja"] },
        ["polea_baja"],
      ),
    ).toBe(false);
  });

  it("si no cabe el volumen, el aviso trae las opciones", () => {
    const r = build({ daysPerWeek: 2, sessionMinutes: 45 });
    expect(r.shortByTime.length).toBeGreaterThan(0);
    const w = r.warnings.find((x) => x.includes("Opciones"))!;
    expect(w).toMatch(/subir a unos \d+ min por sesión/);
    expect(w).toMatch(/agregar un día \(3 en vez de 2\)/);
    expect(w).toMatch(/aceptar un poco menos/);
    const five = build({ daysPerWeek: 5, sessionMinutes: 30 });
    if (five.shortByTime.length)
      expect(five.warnings.join(" ")).not.toMatch(/agregar un día/);
  });
});

describe("pelota (revisión del dueño)", () => {
  const BALLS = ["fitball", "bosu", "balon_medicinal"];
  const all = (r: EngineRoutine) =>
    r.days.flatMap((d) => d.slots.flatMap((s) => [s.exercise, ...s.options]));

  it("sin pelota en el inventario, nada pide pelota", () => {
    for (const inventory of [
      HOME,
      ["mancuernas", "bandas_elasticas", "banco_ajustable"],
      GYM.filter((x) => !BALLS.includes(x)),
    ])
      for (const daysPerWeek of [2, 3, 4, 5])
        for (const seed of [1, 2, 3, 777]) {
          const r = build({ seed, daysPerWeek, inventory });
          for (const e of all(r))
            expect(e.equipment.some((x) => BALLS.includes(x))).toBe(false);
        }
  });

  it("el preajuste de casa con mancuernas ya no marca la pelota", () => {
    expect(HOME).not.toContain("fitball");
  });

  it("un ejercicio que dice pelota y no la pide solo vale si hay pelota", () => {
    expect(
      needsUnlistedBall({
        name: "Crunch en pelota de estabilidad",
        equipment: [],
      }),
    ).toBe(true);
    expect(
      needsUnlistedBall({
        name: "Crunch en pelota de estabilidad",
        equipment: ["fitball"],
      }),
    ).toBe(false);
    expect(needsUnlistedBall({ name: "Crunch", equipment: [] })).toBe(false);
  });

  it("los «con peso» sobre la pelota piden su pesa", () => {
    const byId = new Map(catalog.map((e) => [e.id, e.equipment]));
    expect(byId.get("06846f38-4fe2-4e93-97bb-1f54968d0a4d")).toContain(
      "mancuernas",
    );
    expect(byId.get("1bb8e364-0ca6-42e9-919e-837f38c0f250")).toContain(
      "balon_medicinal",
    );
  });
});

describe("experiencia sin registrar (RUT-EXP-01, decisión del dueño)", () => {
  it("la rutina se arma como principiante; el crecimiento usa la meta de avanzado", () => {
    expect(routineExperience(null)).toBe("menos_6_meses");
    expect(routineExperience(undefined, null)).toBe("menos_6_meses");
    // Lo que respondió en el cuestionario manda sobre el valor por defecto.
    expect(routineExperience(null, "2_5_anos")).toBe("2_5_anos");
    expect(growthLevel(null)).toBe("avanzado");

    const unknown = build({ experience: routineExperience(null) });
    const beginner = build({ experience: "menos_6_meses" });
    expect(ids(unknown)).toEqual(ids(beginner));
    expect(
      volumeTargets({ experience: routineExperience(null), priorities: [] }),
    ).toEqual(volumeTargets({ experience: "menos_6_meses", priorities: [] }));
    expect(unknown.days.length).toBeGreaterThan(0);
  });
});
