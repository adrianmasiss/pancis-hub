import { describe, expect, it } from "vitest";
import {
  avoidedBy,
  checkRoutine,
  injuryRulesFor,
  limitNote,
  questionnaireDefaults,
  weeklyPlan,
  type RoutineDayInput,
} from "./routine";

const ex = (fn: string, sets = 2, name = fn) => ({ name, fn, sets });

/** R2 upper/lower A/B, bien armada. */
const R2: RoutineDayInput[] = [
  {
    name: "Upper A",
    exercises: [
      ex("pecho_medio"),
      ex("dorsal"),
      ex("deltoide_medio"),
      ex("biceps"),
      ex("triceps_larga"),
    ],
  },
  {
    name: "Lower A",
    exercises: [
      ex("cuadriceps_compuesto"),
      ex("isquios_flexion"),
      ex("gluteo_extension"),
      ex("gemelo"),
      ex("abdomen"),
    ],
  },
  {
    name: "Upper B",
    exercises: [
      ex("pecho_superior"),
      ex("espalda_grosor"),
      ex("deltoide_posterior"),
      ex("braquial"),
      ex("triceps_lateral"),
    ],
  },
  {
    name: "Lower B",
    exercises: [
      ex("isquios_bisagra"),
      ex("cuadriceps_aislado"),
      ex("aductores"),
      ex("soleo"),
      ex("core"),
    ],
  },
];

describe("lesiones (§7.2)", () => {
  const rodilla = injuryRulesFor(["Rodilla"]);
  it("quita zancadas, búlgaras y saltos con rodilla", () => {
    expect(avoidedBy("Sentadilla búlgara con barra", rodilla)).toBe("rodilla");
    expect(avoidedBy("Zancadas caminando con barra", rodilla)).toBe("rodilla");
    expect(avoidedBy("Saltos al cajón continuos", rodilla)).toBe("rodilla");
    expect(avoidedBy("Curl femoral sentado", rodilla)).toBeNull();
  });
  it("prensa y sentadilla quedan con «rango sin dolor»", () => {
    expect(limitNote("Prensa de piernas 45°", rodilla)).toMatch(
      /rango sin dolor/,
    );
    expect(limitNote("Hip thrust", rodilla)).toBeNull();
  });
  it("hombro: tras nuca y fondos; espalda baja: peso muerto", () => {
    expect(
      avoidedBy("Press militar tras nuca", injuryRulesFor(["hombro"])),
    ).toBe("hombro");
    expect(avoidedBy("Fondos en paralelas", injuryRulesFor(["hombro"]))).toBe(
      "hombro",
    );
    expect(
      avoidedBy(
        "Peso muerto rumano con déficit",
        injuryRulesFor(["espalda baja"]),
      ),
    ).toBe("espalda baja");
    expect(
      avoidedBy(
        "Remo en máquina con apoyo de pecho",
        injuryRulesFor(["espalda baja"]),
      ),
    ).toBeNull();
  });
});

describe("validador de rutina (§7.4)", () => {
  it("una R2 completa pasa todo", () => {
    expect(checkRoutine(R2).filter((c) => !c.ok)).toEqual([]);
  });
  it("detecta redundancia, frecuencia baja y patrones faltantes", () => {
    const bad: RoutineDayInput[] = [
      {
        name: "Día 1",
        exercises: [
          ex("pecho_medio"),
          ex("pecho_medio"),
          ex("pecho_superior"),
          ex("dorsal"),
        ],
      },
      {
        name: "Día 2",
        exercises: [ex("cuadriceps_compuesto"), ex("isquios_flexion")],
      },
      { name: "Día 3", exercises: [ex("dorsal"), ex("deltoide_medio")] },
    ];
    const failed = checkRoutine(bad)
      .filter((c) => !c.ok)
      .map((c) => c.id);
    expect(failed).toEqual(
      expect.arrayContaining([
        "RUT-REDUND-01",
        "RUT-FREC-01",
        "RUT-COBERTURA-01",
      ]),
    );
  });
  it("sesiones demasiado largas", () => {
    const long = R2.map((d) => ({
      ...d,
      exercises: d.exercises.map((e) => ({ ...e, sets: 5, restSeconds: 180 })),
    }));
    expect(checkRoutine(long).find((c) => c.id === "RUT-DURACION-01")!.ok).toBe(
      false,
    );
  });
  it("2 días: semana corta, frecuencia y cobertura no son error", () => {
    const failed = checkRoutine(R2.slice(0, 2))
      .filter((c) => !c.ok)
      .map((c) => c.id);
    expect(failed).toEqual([]);
  });
  it("1 o 6 días quedan fuera del rango del método (2–5)", () => {
    const six = [...R2, ...R2, ...R2.slice(0, 2)];
    const days = (d: typeof R2) =>
      checkRoutine(d).find((c) => c.id === "RUT-DIAS-01")!.ok;
    expect(days(R2.slice(0, 1))).toBe(false);
    expect(days(six)).toBe(false);
  });
});

describe("la semana (§7.5)", () => {
  it("3 días full body: lunes, miércoles y viernes, con intervalos y zona 2", () => {
    const w = weeklyPlan({
      dayNames: ["A", "B", "A"],
      phase: "deficit_moderado",
      sport: "ninguno",
    });
    expect(w.days.map((d) => d.what.slice(0, 5))).toEqual([
      "Pesas",
      "Inter",
      "Pesas",
      "Zona ",
      "Pesas",
      "Desca",
      "Desca",
    ]);
    expect(w.days[0]!.what).toMatch(/caminata inclinada/);
  });
  it("el deporte reemplaza la sesión de calidad; sin déficit no hay caminata extra", () => {
    const w = weeklyPlan({
      dayNames: ["U", "L", "U", "L"],
      phase: "mantenimiento",
      sport: "deporte",
    });
    expect(w.days.some((d) => /Tu deporte/.test(d.what))).toBe(true);
    expect(w.days[0]!.what).not.toMatch(/caminata/);
  });
});

describe("valores iniciales desde el perfil", () => {
  it("mapea equipo, lesiones y minutos", () => {
    const d = questionnaireDefaults({
      equipment: "casa",
      injuryList: ["rodilla"],
      sessionMinutes: 45,
      injuries: "me duele la rodilla",
    });
    expect(d.equipment).toEqual(["mancuernas", "bandas"]);
    expect(d.injuries).toEqual(["rodilla"]);
    expect(d.limitations).toBe("me duele la rodilla");
  });
});
