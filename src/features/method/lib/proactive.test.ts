import { describe, expect, it } from "vitest";
import { proactiveMessage, type ProactiveInput } from "./proactive";

const base: ProactiveInput = {
  today: "2026-12-02",
  phase: "deficit_moderado",
  daysInPhase: 20,
  stepsGoal: 10000,
  loadsDown2Weeks: false,
  recentDays: [],
};

describe("mensajes proactivos (§14.5)", () => {
  it("nada en un día normal", () => {
    expect(proactiveMessage(base)).toBeNull();
  });
  it("diet break del 15 al 17 de diciembre, solo en déficit", () => {
    expect(proactiveMessage({ ...base, today: "2026-12-15" })?.id).toBe(
      "diet-break",
    );
    expect(
      proactiveMessage({ ...base, today: "2026-12-15", phase: "mantenimiento" })
        ?.id,
    ).not.toBe("diet-break");
  });
  it("plan nuevo: aviso del agua", () => {
    expect(proactiveMessage({ ...base, daysInPhase: 0 })?.id).toBe(
      "plan-nuevo",
    );
  });
  it("tres días bajo la meta de pasos", () => {
    const recentDays = [
      { date: "2026-12-01", steps: 6000, sleepHours: 8 },
      { date: "2026-11-30", steps: 7000, sleepHours: 8 },
      { date: "2026-11-29", steps: 5000, sleepHours: 8 },
    ];
    expect(proactiveMessage({ ...base, recentDays })?.id).toBe("pasos");
  });
  it("sueño corto varios días gana a los pasos", () => {
    const recentDays = [
      { date: "2026-12-01", steps: 6000, sleepHours: 6 },
      { date: "2026-11-30", steps: 7000, sleepHours: 5.5 },
      { date: "2026-11-29", steps: 5000, sleepHours: 6.5 },
    ];
    expect(proactiveMessage({ ...base, recentDays })?.id).toBe("sueno");
  });
  it("domingo: check-in", () => {
    expect(proactiveMessage({ ...base, today: "2026-12-06" })?.id).toBe(
      "domingo",
    );
  });
  it("hoy no cuenta todavía (el día no terminó)", () => {
    const recentDays = [
      { date: "2026-12-02", steps: 100, sleepHours: 8 },
      { date: "2026-12-01", steps: 12000, sleepHours: 8 },
      { date: "2026-11-30", steps: 6000, sleepHours: 8 },
      { date: "2026-11-29", steps: 6000, sleepHours: 8 },
    ];
    expect(proactiveMessage({ ...base, recentDays })).toBeNull();
  });
});

// D-P9-07: la tarjeta de sueño sigue usando los días registrados; si no hay
// ninguno con sueño, usa lo que contestó en el cuestionario.
describe("tarjeta de sueño sin registros (D-P9-07)", () => {
  it("sin días con sueño y 5 h contestadas: aparece con lo contestado", () => {
    const m = proactiveMessage({ ...base, answeredSleepHours: 5 });
    expect(m?.id).toBe("sueno");
    expect(m?.title).toMatch(/Dijiste que duermes unas 5 h/);
    expect(m?.action?.href).toBe("/progreso");
  });
  it("contestó 7,5 h: no aparece", () => {
    expect(proactiveMessage({ ...base, answeredSleepHours: 7.5 })).toBeNull();
  });
  it("con días registrados mandan los días, no la respuesta", () => {
    const recentDays = [
      { date: "2026-12-01", steps: 12000, sleepHours: 8 },
      { date: "2026-11-30", steps: 12000, sleepHours: 8 },
      { date: "2026-11-29", steps: 12000, sleepHours: 7.5 },
    ];
    expect(
      proactiveMessage({ ...base, recentDays, answeredSleepHours: 5 }),
    ).toBeNull();
  });
  it("con días registrados cortos, el aviso de siempre", () => {
    const recentDays = [
      { date: "2026-12-01", steps: 12000, sleepHours: 6 },
      { date: "2026-11-30", steps: 12000, sleepHours: 5.5 },
      { date: "2026-11-29", steps: 12000, sleepHours: 6 },
    ];
    expect(
      proactiveMessage({ ...base, recentDays, answeredSleepHours: 8 })?.title,
    ).toMatch(/Varios días durmiendo menos de 7 h/);
  });
});
