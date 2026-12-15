import { describe, expect, it } from "vitest";
import { buildRoutine } from "@/features/method/lib/routine-engine";
import {
  loadCatalogV2,
  loadEquipmentGroups,
} from "@/features/method/lib/catalog-fixture.test-helper";
import { machineItemIds, presetItems } from "@/features/method/lib/equipment";
import { applyWriting, writingPrompt } from "./routine-writing";

const equipment = [...loadEquipmentGroups()].map(([id, group_id]) => ({
  id,
  group_id,
}));
const routine = buildRoutine(
  {
    seed: 42,
    daysPerWeek: 3,
    sessionMinutes: 60,
    experience: "6_24_meses",
    priorities: [],
    injuryZones: [],
    inventory: presetItems("gimnasio_completo", equipment),
    machineItems: machineItemIds(equipment),
  },
  loadCatalogV2(),
);
const slot = routine.days[0]!.slots.find((s) => s.options.length > 0)!;

describe("lo que hace la IA con la rutina", () => {
  it("sin respuesta, queda la rutina del código", () => {
    const out = applyWriting(routine, null);
    expect(out.routine).toBe(routine);
    expect(out.swaps).toBe(0);
  });

  it("puede cambiar por una opción del mismo hueco y nunca toca los números", () => {
    const out = applyWriting(routine, {
      name: "Mi rutina",
      notes: "Progresa con doble progresión.",
      exercises: [{ key: slot.key, choice: "b", why: "Le gusta más (ref b)." }],
    });
    const after = out.routine.days[0]!.slots.find((s) => s.key === slot.key)!;
    expect(out.swaps).toBe(1);
    expect(after.exercise.id).toBe(slot.options[0]!.id);
    expect(after.why).toBe("Le gusta más.");
    for (const k of [
      "sets",
      "repsMin",
      "repsMax",
      "rirMin",
      "rirMax",
      "restMin",
      "restMax",
    ] as const)
      expect(after[k]).toBe(slot[k]);
  });

  it("ignora refs inventadas y claves que no existen", () => {
    const out = applyWriting(routine, {
      name: "",
      notes: "",
      exercises: [
        { key: slot.key, choice: "z", why: "" },
        { key: "no-existe", choice: "b", why: "x" },
      ],
    });
    expect(out.swaps).toBe(0);
    expect(
      out.routine.days[0]!.slots.find((s) => s.key === slot.key)!.exercise.id,
    ).toBe(slot.exercise.id);
    expect(out.name).toBeNull();
  });

  it("el pedido no lleva las escalas internas 1–10", () => {
    const prompt = writingPrompt(routine, {
      experiencia: "6–24 meses",
      prioridades: [],
      molestias: [],
      notas: null,
    });
    expect(prompt).not.toMatch(
      /stability|technique|estabilidad|tecnica|jointLoad/,
    );
  });
});
