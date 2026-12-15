import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  cardsKey,
  cardsNumbersMatch,
  homeCards,
  numbersIn,
  planWeekdays,
  type CardSession,
  type CardsInput,
} from "./home-cards";

const V = reglas.valores;
const TODAY = "2026-12-15";

/** Fecha `n` días antes de hoy. */
const ago = (n: number) =>
  new Date(Date.parse(`${TODAY}T12:00:00Z`) - n * 86_400_000)
    .toISOString()
    .slice(0, 10);

const set = (exerciseId: string, muscle: string, kg: number, reps: number) => ({
  exerciseId,
  name: { press: "Press banca", sentadilla: "Sentadilla", remo: "Remo" }[
    exerciseId
  ]!,
  muscle,
  kg,
  reps,
});

const PLAN: CardsInput["plan"] = {
  since: ago(40),
  days: [
    {
      id: "upper",
      name: "Upper A",
      exercises: [
        { muscle: "pecho", sets: 3 },
        { muscle: "espalda", sets: 3 },
      ],
    },
    {
      id: "lower",
      name: "Lower A",
      exercises: [{ muscle: "piernas", sets: 3 }],
    },
  ],
};

const BASE: CardsInput = {
  today: TODAY,
  sessions: [],
  plan: PLAN,
  nextDayId: "upper",
  weight: null,
  muscleLabel: (m) => m,
};

/** Sesiones de un mes con press y sentadilla subiendo. */
function risingMonth(): CardSession[] {
  return [25, 18, 11, 4].map((d, k) => ({
    date: ago(d),
    planDayId: k % 2 ? "lower" : "upper",
    sets: [
      set("press", "pecho", 80 + k * 2.5, 8),
      set("press", "pecho", 80 + k * 2.5, 8),
      set("press", "pecho", 80 + k * 2.5, 8),
      set("sentadilla", "piernas", 100 + k * 5, 6),
      set("sentadilla", "piernas", 100 + k * 5, 6),
      set("sentadilla", "piernas", 100 + k * 5, 6),
      set("remo", "espalda", 60, 10),
      set("remo", "espalda", 60, 10),
      set("remo", "espalda", 60, 10),
    ],
  }));
}

describe("tarjetas del inicio (§7.2, INICIO-TARJ-01)", () => {
  it("máximo 3 tarjetas, ordenadas por importancia", () => {
    const cards = homeCards({
      ...BASE,
      sessions: risingMonth(),
      weight: {
        phase: "deficit_moderado",
        weekNumber: 5,
        weightKg: 80,
        avgCurrent: 79.6,
        avgPrevious: 80,
        experience: "6_24_meses",
      },
    });
    expect(cards.length).toBeLessThanOrEqual(V.tarjetas_inicio_max);
    expect(cards.map((c) => c.id)).toEqual([
      "rendimiento",
      "peso",
      "constancia",
    ]);
  });

  it("rendimiento: el 1RM estimado sube en 4 semanas", () => {
    const card = homeCards({ ...BASE, sessions: risingMonth() }).find(
      (c) => c.id === "rendimiento",
    )!;
    // Press 80→87,5 ×8 (+9,4 %), sentadilla 100→115 ×6 (+15 %), remo igual
    // (0 %): promedio ~8 %.
    expect(card.title).toBe("Tu fuerza subió 8 %");
    expect(card.text).toContain("sobre todo en Sentadilla y Press banca");
  });

  it("rendimiento bajando: 2+ ejercicios 2 sesiones seguidas → revisar sueño y calorías", () => {
    const sessions: CardSession[] = [10, 6, 2].map((d, k) => ({
      date: ago(d),
      planDayId: "upper",
      sets: [
        set("press", "pecho", 80 - k * 5, 8),
        set("sentadilla", "piernas", 100 - k * 5, 6),
      ],
    }));
    const [first] = homeCards({ ...BASE, sessions });
    expect(first).toMatchObject({ id: "rendimiento_baja", tone: "atencion" });
    expect(first!.text).toContain("Revisemos sueño y calorías");
  });

  it("un solo día malo no alarma", () => {
    const sessions: CardSession[] = [10, 6, 2].map((d, k) => ({
      date: ago(d),
      planDayId: "upper",
      sets: [
        set("press", "pecho", k === 2 ? 70 : 80, 8),
        set("sentadilla", "piernas", k === 2 ? 90 : 100, 6),
      ],
    }));
    expect(homeCards({ ...BASE, sessions }).map((c) => c.id)).not.toContain(
      "rendimiento_baja",
    );
  });

  it("músculo descuidado: lo que la rutina tenía planeado de lunes a hoy, con la meta semanal y el próximo día", () => {
    // Martes 15. Con 2 días el motor usa lunes y jueves: hasta hoy tocaba
    // solo Upper A (6 series de espalda), no 12 × 2 / 7.
    const plan: CardsInput["plan"] = {
      since: ago(40),
      days: [
        {
          id: "upper",
          name: "Upper A",
          exercises: [
            { muscle: "pecho", sets: 3 },
            { muscle: "espalda", sets: 6 },
          ],
        },
        {
          id: "upper-b",
          name: "Upper B",
          exercises: [{ muscle: "espalda", sets: 6 }],
        },
      ],
    };
    const sessions: CardSession[] = [
      // Sábado de la semana pasada: no cuenta para esta.
      {
        date: ago(3),
        planDayId: "upper-b",
        sets: Array.from({ length: 6 }, () => set("remo", "espalda", 60, 10)),
      },
      {
        date: ago(1),
        planDayId: "upper",
        sets: [
          set("press", "pecho", 80, 8),
          set("press", "pecho", 80, 8),
          set("remo", "espalda", 60, 10),
        ],
      },
    ];
    const card = homeCards({ ...BASE, plan, sessions }).find(
      (c) => c.id === "musculo",
    )!;
    expect(card.text).toBe(
      "Hasta hoy tu rutina tenía 6 series de espalda y llevas 1; tu meta semanal es 12. Tu próximo día con espalda es «Upper A»: empieza por esos ejercicios.",
    );
  });

  it("músculo descuidado: no avisa antes del día que toca ese músculo", () => {
    // Rutina de lunes (pecho) y jueves (piernas). El martes, piernas no
    // tocaba todavía: repartir 3 series entre 7 días habría avisado.
    const sessions: CardSession[] = [
      {
        date: ago(1),
        planDayId: "upper",
        sets: [
          set("press", "pecho", 80, 8),
          set("press", "pecho", 80, 8),
          set("press", "pecho", 80, 8),
          set("remo", "espalda", 60, 10),
          set("remo", "espalda", 60, 10),
          set("remo", "espalda", 60, 10),
        ],
      },
    ];
    const plan = { ...PLAN!, weekdays: [0, 3] };
    expect(
      homeCards({ ...BASE, plan, sessions }).map((c) => c.id),
    ).not.toContain("musculo");
    // Con piernas el lunes y pecho el jueves, sí falta piernas.
    const swapped = { ...PLAN!, weekdays: [3, 0] };
    const card = homeCards({ ...BASE, plan: swapped, sessions }).find(
      (c) => c.id === "musculo",
    )!;
    expect(card.title).toBe("Esta semana no entrenaste piernas");
  });

  it("los días de la rutina siguen los que eligió la persona", () => {
    expect(planWeekdays(2, ["mar", "vie"])).toEqual([1, 4]);
    // Más días elegidos que días de rutina: los que dejan menos días seguidos.
    expect(planWeekdays(2, ["lun", "mar", "jue"])).toEqual([0, 3]);
    // Sin elección, los del motor.
    expect(planWeekdays(3, undefined)).toEqual([0, 2, 4]);
    expect(planWeekdays(6, undefined)).toBeNull();
  });

  it("músculo descuidado el domingo: la semana completa", () => {
    const sunday = "2026-12-20";
    const sessions: CardSession[] = [
      {
        date: "2026-12-16",
        planDayId: "upper",
        sets: [
          set("press", "pecho", 80, 8),
          set("press", "pecho", 80, 8),
          set("press", "pecho", 80, 8),
          set("remo", "espalda", 60, 10),
        ],
      },
    ];
    const card = homeCards({ ...BASE, today: sunday, sessions }).find(
      (c) => c.id === "musculo",
    )!;
    expect(card.text).toMatch(/^Esta semana llevas 0 de 3 series de piernas\./);
  });

  it("sin músculo descuidado si la rutina tiene menos de una semana", () => {
    const cards = homeCards({
      ...BASE,
      plan: { ...PLAN!, since: ago(3) },
      sessions: [{ date: ago(1), planDayId: "upper", sets: [] }],
    });
    expect(cards.map((c) => c.id)).not.toContain("musculo");
  });

  it("constancia: sesiones hechas / planeadas en 4 semanas", () => {
    const card = homeCards({ ...BASE, sessions: risingMonth() }).find(
      (c) => c.id === "constancia",
    )!;
    expect(card.title).toBe(`4 de ${2 * V.tarjetas_ventana_semanas} sesiones`);
  });

  it("peso frente a la meta: en rango y fuera de ritmo", () => {
    const w = {
      phase: "deficit_moderado" as const,
      weekNumber: 5,
      weightKg: 80,
      avgPrevious: 80,
      experience: null,
    };
    const ok = homeCards({
      ...BASE,
      plan: null,
      weight: { ...w, avgCurrent: 79.6 },
    });
    expect(ok[0]).toMatchObject({ id: "peso", tone: "bien" });
    expect(ok[0]!.text).toBe(
      "Bajas 0,40 kg por semana; la meta es 0,40–0,80 kg por semana. Vas en rango: sigue igual.",
    );
    const slow = homeCards({
      ...BASE,
      plan: null,
      weight: { ...w, avgCurrent: 79.9 },
    });
    expect(slow[0]).toMatchObject({ id: "peso", tone: "atencion" });
    // Semana 1: agua y glucógeno; no se juzga.
    expect(
      homeCards({
        ...BASE,
        plan: null,
        weight: { ...w, weekNumber: 1, avgCurrent: 79.9 },
      }),
    ).toEqual([]);
  });
});

describe("fin de bloque (§7.5, BLOQUE-01)", () => {
  it("con 8+ semanas en la misma rutina propone rotar 1–2 ejercicios", () => {
    const old = { ...PLAN!, since: ago(V.bloque_semanas[0]! * 7 + 1) };
    const card = homeCards({
      ...BASE,
      plan: old,
      sessions: risingMonth(),
    }).find((c) => c.id === "bloque")!;
    expect(card.title).toBe(
      `Terminaste un bloque de ${V.bloque_semanas[0]} semanas`,
    );
    expect(card.text).toContain("rotar 1–2 ejercicios por sesión");
    expect(
      homeCards({ ...BASE, sessions: risingMonth() }).map((c) => c.id),
    ).not.toContain("bloque");
  });
});

describe("fin de la pausa de dieta (AJ-PAUSA-FIN-01)", () => {
  it("avisa primero, con a qué fase se vuelve", () => {
    const cards = homeCards({
      ...BASE,
      sessions: risingMonth(),
      pauseEnded: { resumeLabel: "déficit moderado" },
    });
    expect(cards[0]).toMatchObject({ id: "pausa", tone: "atencion" });
    expect(cards[0]!.text).toContain(
      `Cumpliste las ${V.pausa_dieta_semanas} semanas en mantenimiento`,
    );
    expect(cards[0]!.text).toContain("volver a déficit moderado");
  });
});

describe("peso algo lento pero sobre el mínimo del check-in", () => {
  it("no es alarma: tono neutro", () => {
    // 80 kg: meta 0,40–0,80; el check-in actúa bajo 0,20. Baja 0,30.
    const card = homeCards({
      ...BASE,
      plan: null,
      weight: {
        phase: "deficit_moderado",
        weekNumber: 5,
        weightKg: 80,
        avgPrevious: 80,
        avgCurrent: 79.7,
        experience: null,
      },
    }).find((c) => c.id === "peso")!;
    expect(card.tone).toBe("neutro");
    expect(card.text).toContain("por debajo de 0,20 kg por semana");
  });
});

describe("el modelo solo redacta (§7.2)", () => {
  const card = {
    title: "Tu fuerza subió 8 %",
    text: "En las últimas 4 semanas tu 1RM estimado subió 8 % de promedio.",
  };
  it("acepta un texto con los mismos números", () => {
    expect(
      cardsNumbersMatch(card, {
        title: "+8 % de fuerza",
        text: "Subiste 8 % en 4 semanas. ¡Buen trabajo!",
      }),
    ).toBe(true);
  });
  it("rechaza un número inventado o cambiado", () => {
    expect(
      cardsNumbersMatch(card, {
        title: "+10 % de fuerza",
        text: "En 4 semanas.",
      }),
    ).toBe(false);
  });
  it("normaliza decimales", () => {
    expect(numbersIn("0,40 kg y 0.4 kg")).toEqual(["0.4", "0.4"]);
  });
  it("la clave cambia si cambia un dato", () => {
    const a = homeCards({ ...BASE, sessions: risingMonth() });
    const b = homeCards({ ...BASE, sessions: risingMonth().slice(1) });
    expect(cardsKey(a)).not.toBe(cardsKey(b));
  });
});
