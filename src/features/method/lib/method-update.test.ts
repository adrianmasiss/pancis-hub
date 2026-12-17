import { describe, expect, it } from "vitest";
import { methodUpdate, ruleChanges, showRuleValue } from "./method-update";

const current = {
  proteina_deficit_g_kg: 2.2,
  sodio_max_mg_dia_hipertension: 2000,
  reps: { compuesto: [6, 10] },
  creatina_g_dia: [3, 5],
};

describe("aviso «Hay una actualización del método» (§2)", () => {
  it("al día: sin aviso", () => {
    expect(
      methodUpdate({
        plan: "dieta",
        origin: "ia",
        planVersion: "2026.12.16",
        currentVersion: "2026.12.16",
        old: null,
        current,
      }),
    ).toBeNull();
  });

  it("un plan del coach o la nutricionista no depende de las reglas", () => {
    expect(
      methodUpdate({
        plan: "dieta",
        origin: "coach",
        planVersion: "2026.12.07.2",
        currentVersion: "2026.12.16",
        old: { ...current, proteina_deficit_g_kg: 2 },
        current,
      }),
    ).toBeNull();
  });

  it("muestra el antes y el después de las reglas de la dieta que cambiaron", () => {
    const u = methodUpdate({
      plan: "dieta",
      origin: "ia",
      planVersion: "2026.12.14",
      currentVersion: "2026.12.16",
      old: { proteina_deficit_g_kg: 2, reps: { compuesto: [8, 12] } },
      current,
    });
    expect(u?.from).toBe("2026.12.14");
    expect(u?.to).toBe("2026.12.16");
    const keys = u!.changes.map((c) => c.key);
    expect(keys).toContain("proteina_deficit_g_kg");
    expect(keys).toContain("sodio_max_mg_dia_hipertension");
    // Las reps son de la rutina; la creatina no cambia ningún plan.
    expect(keys).not.toContain("reps");
    expect(keys).not.toContain("creatina_g_dia");
    const p = u!.changes.find((c) => c.key === "proteina_deficit_g_kg")!;
    expect([p.before, p.after]).toEqual(["2", "2,2"]);
    const na = u!.changes.find(
      (c) => c.key === "sodio_max_mg_dia_hipertension",
    )!;
    expect(na.before).toBe("no existía");
  });

  it("la rutina solo mira las reglas de entrenamiento", () => {
    const changes = ruleChanges(
      "rutina",
      { reps: { compuesto: [8, 12] }, proteina_deficit_g_kg: 2 },
      current,
    );
    expect(changes.map((c) => c.key)).toEqual(["reps"]);
  });

  it("si la base cambió pero nada que use el plan, no avisa", () => {
    expect(
      methodUpdate({
        plan: "rutina",
        origin: "ia",
        planVersion: "2026.12.15",
        currentVersion: "2026.12.16",
        old: { ...current, proteina_deficit_g_kg: 2 },
        current,
      }),
    ).toBeNull();
  });

  it("un plan del motor sin versión guardada avisa sin inventar cambios", () => {
    const u = methodUpdate({
      plan: "rutina",
      origin: "ia",
      planVersion: null,
      currentVersion: "2026.12.16",
      old: null,
      current,
    });
    expect(u).toEqual({
      plan: "rutina",
      from: null,
      to: "2026.12.16",
      changes: [],
    });
  });

  it("los rangos se leen con guion y las tablas con sus nombres", () => {
    expect(showRuleValue([3, 5])).toBe("3–5");
    expect(showRuleValue({ compuesto: [6, 10], brazos_max: 12 })).toBe(
      "compuesto: 6–10; brazos máx.: 12",
    );
    // Las claves sin tildes se escriben como se leen.
    expect(showRuleValue(["2_5_anos", "mas_5_anos"])).toBe(
      "2–5 años, más 5 años",
    );
    expect(showRuleValue({ sueno_alarma_h: 7 })).toBe("sueño alarma h: 7");
  });

  it("el orden de las claves (jsonb lo cambia) no cuenta como cambio", () => {
    expect(
      ruleChanges(
        "rutina",
        { reps: { b: [1, 2], a: 1 } },
        { reps: { a: 1, b: [1, 2] } },
      ),
    ).toEqual([]);
  });

  it("en una tabla solo muestra las entradas que cambiaron", () => {
    const [c] = ruleChanges(
      "rutina",
      { reps: { compuesto: [6, 10], brazos_max: 12, viejo: 1 } },
      { reps: { compuesto: [6, 12], brazos_max: 12, nuevo: 2 } },
    );
    expect(c!.before).toBe("compuesto: 6–10; viejo: 1");
    expect(c!.after).toBe("compuesto: 6–12; nuevo: 2");
  });
});
