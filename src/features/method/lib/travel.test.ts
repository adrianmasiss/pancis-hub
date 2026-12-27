import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import { buildRoutine, type EngineInput } from "./routine-engine";
import { ACTION } from "./routine-actions";
import { slotIsCompound } from "./routine-engine";
import {
  buildTravelRoutine,
  travelDatesError,
  travelGapWarning,
} from "./travel";
import {
  loadCatalogV2,
  loadEquipmentGroups,
} from "./catalog-fixture.test-helper";
import { machineItemIds, presetItems } from "./equipment";

const T = reglas.valores.viaje;
const catalog = loadCatalogV2();
const equipment = [...loadEquipmentGroups()].map(([id, group_id]) => ({
  id,
  group_id,
}));

const base: EngineInput = {
  seed: 918273,
  daysPerWeek: 4,
  sessionMinutes: 75,
  experience: "6_24_meses",
  priorities: [],
  injuryZones: [],
  inventory: presetItems("gimnasio_basico", equipment),
  machineItems: machineItemIds(equipment),
};
const machines = new Set(base.machineItems);

describe("modo viaje (VIAJE-01): la rutina", () => {
  it("valores del registro", () => {
    expect(T).toMatchObject({
      semanas_max: 4,
      dias_por_semana: 2,
      sesion_min: 60,
      series_compuesto: 2,
      series_aislado: 1,
      rir: [0, 1],
      rir_principiante: [1, 2],
      max_dias_entre_sesiones: 5,
    });
  });

  it("2 días de cuerpo completo, aunque la persona entrene 4", () => {
    const r = buildTravelRoutine(base, catalog);
    expect(r.days).toHaveLength(T.dias_por_semana);
    expect(r.split.label).toMatch(/Viaje: cuerpo completo/);
    for (const d of r.days) expect(d.slots.length).toBeGreaterThan(2);
  });

  it("2 series en compuestos y 1 en aislados; RIR 0–1 en máquinas y aislados, 1 en compuestos libres", () => {
    const r = buildTravelRoutine(base, catalog);
    for (const s of r.days.flatMap((d) => d.slots)) {
      const compound = slotIsCompound(ACTION[s.action], s.exercise);
      const machine = s.exercise.equipment.some((id) => machines.has(id));
      expect(s.sets, s.exercise.name).toBe(
        compound ? T.series_compuesto : T.series_aislado,
      );
      expect([s.rirMin, s.rirMax], s.exercise.name).toEqual(
        compound && !machine ? T.rir_compuesto_libre : T.rir,
      );
      expect(s.ruleIds).toContain("VIAJE-01");
      // El fallo nunca en un compuesto con peso libre (§5.5).
      if (compound && !machine) expect(s.failureOk).toBe(false);
    }
  });

  it("principiantes (menos de 6 meses): RIR 1–2, nunca al fallo", () => {
    const r = buildTravelRoutine(
      { ...base, experience: "menos_6_meses" },
      catalog,
    );
    for (const s of r.days.flatMap((d) => d.slots)) {
      expect([s.rirMin, s.rirMax]).toEqual(T.rir_principiante);
      expect(s.failureOk).toBe(false);
    }
    expect(r.notes.join(" ")).toMatch(/1–2 repeticiones en reserva/);
  });

  it("entra en la sesión de viaje", () => {
    const r = buildTravelRoutine(base, catalog);
    for (const d of r.days)
      expect(d.minutes).toBeLessThanOrEqual(T.sesion_min);
  });

  it("solo con el equipo del hotel (mancuernas)", () => {
    const inv = presetItems("casa_mancuernas", equipment);
    const r = buildTravelRoutine({ ...base, inventory: inv }, catalog);
    const have = new Set(inv);
    for (const s of r.days.flatMap((d) => d.slots))
      expect(
        s.exercise.equipment.every((id) => have.has(id)),
        s.exercise.name,
      ).toBe(true);
  });

  it("la rutina normal de 2 días (fb2) no cambia", () => {
    const normal = buildRoutine({ ...base, daysPerWeek: 2 }, catalog);
    const again = buildRoutine({ ...base, daysPerWeek: 2 }, catalog);
    expect(normal).toEqual(again);
    expect(normal.split.label).not.toMatch(/Viaje/);
    expect(normal.days.flatMap((d) => d.slots).some((s) =>
      s.ruleIds.includes("VIAJE-01"),
    )).toBe(false);
  });
});

describe("modo viaje: fechas y aviso", () => {
  const today = "2026-12-27";
  it("hasta 4 semanas (28 días), sin empezar en el pasado", () => {
    expect(travelDatesError("2026-12-27", "2027-01-23", today)).toBeNull();
    expect(travelDatesError("2026-12-27", "2027-01-24", today)).toMatch(
      /4 semanas/,
    );
    expect(travelDatesError("2026-12-26", "2026-12-30", today)).toMatch(
      /pasado/,
    );
    expect(travelDatesError("2026-12-30", "2026-12-28", today)).toMatch(
      /después de la salida/,
    );
  });

  it("aviso si pasan más de 5 días sin entrenar (VIAJE-AVISO-01)", () => {
    expect(travelGapWarning("2026-12-22", "2026-12-20", today)).toBeNull();
    expect(travelGapWarning("2026-12-21", "2026-12-20", today)).toMatch(
      /6 días sin entrenar/,
    );
    // Sin sesiones en el viaje: cuenta desde la salida.
    expect(travelGapWarning("2026-12-01", "2026-12-24", today)).toBeNull();
    expect(travelGapWarning(null, "2026-12-20", today)).toMatch(/7 días/);
  });
});
