import { describe, expect, it } from "vitest";
import { recalibrateMaintenance } from "./recalibration";

const DAY = 86_400_000;
const day = (i: number) =>
  new Date(Date.parse("2026-11-01T12:00:00Z") + i * DAY)
    .toISOString()
    .slice(0, 10);

/** 21 días, 2 200 kcal y el peso bajando parejo 1,5 kg en esos 21 días. */
function simulated(kcal = 2200, totalKg = -1.5) {
  const intake = Array.from({ length: 21 }, (_, i) => ({ date: day(i), kcal }));
  const weights = Array.from({ length: 21 }, (_, i) => ({
    date: day(i),
    kg: 80 + (totalKg * i) / 21,
  }));
  return { intake, weights, today: day(20) };
}

describe("CALC-RECAL-01 (§13.1)", () => {
  it("21 días con 2 200 kcal y −1,5 kg de tendencia dan ~2 750 kcal", () => {
    const r = recalibrateMaintenance(simulated());
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.maintenanceKcal).toBe(2750);
    expect(r.avgIntakeKcal).toBe(2200);
    expect(r.loggedDays).toBe(21);
  });

  it("peso estable: el mantenimiento es lo que come", () => {
    const r = recalibrateMaintenance(simulated(2400, 0));
    expect(r.status === "ok" && r.maintenanceKcal).toBe(2400);
  });

  it("usa la tendencia (promedio de 7 días), no pesos sueltos", () => {
    const s = simulated();
    // Un pesaje raro al final (después de una cena salada) casi no mueve nada.
    s.weights[20] = { ...s.weights[20]!, kg: s.weights[20]!.kg + 1.5 };
    const r = recalibrateMaintenance(s);
    expect(r.status === "ok" && r.maintenanceKcal).toBeGreaterThan(2500);
  });

  it("con menos de 2 semanas de registros no recalibra y lo dice", () => {
    const s = simulated();
    s.intake = s.intake.slice(0, 10);
    const r = recalibrateMaintenance(s);
    expect(r.status).toBe("insuficiente");
    expect(r.status === "insuficiente" && r.reason).toMatch(/semanas/);
  });

  it("con un solo peso por semana no hay tendencia", () => {
    const s = simulated();
    s.weights = [s.weights[0]!, s.weights[20]!];
    expect(recalibrateMaintenance(s).status).toBe("insuficiente");
  });

  it("si da menos que el basal, los registros están incompletos", () => {
    const r = recalibrateMaintenance({ ...simulated(1000, 0), bmr: 1700 });
    expect(r.status).toBe("insuficiente");
  });
});
