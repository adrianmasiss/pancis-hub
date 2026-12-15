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
import { checkRoutine, weeklyPlan } from "./routine";
import {
  loadCatalogV2,
  loadEquipmentGroups,
} from "./catalog-fixture.test-helper";
import { machineItemIds, presetItems } from "./equipment";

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
