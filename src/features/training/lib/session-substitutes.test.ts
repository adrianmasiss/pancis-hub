import { describe, expect, it } from "vitest";
import {
  compareMuscles,
  rankAtLeast,
  rankSubstitutes,
} from "./session-substitutes";

const ex = (
  id: string,
  primaryMuscle: string,
  secondaryMuscles: string[] = [],
  extra: { movementPattern?: string; equipment?: string } = {},
) => ({
  id,
  name: id,
  primaryMuscle,
  secondaryMuscles,
  movementPattern: extra.movementPattern ?? null,
  equipment: extra.equipment ?? null,
});

describe("compareMuscles", () => {
  it("mismos músculos es 100 %", () => {
    const remo = ex("remo", "espalda", ["biceps"]);
    expect(
      compareMuscles(remo, ex("otro", "espalda", ["biceps"])).similarity,
    ).toBe(100);
  });

  it("cuenta lo compartido, lo que se pierde y lo que se suma", () => {
    const remo = ex("remo", "espalda", ["biceps", "trapecio"]);
    const jalon = ex("jalon", "espalda", ["biceps", "antebrazo"]);
    const m = compareMuscles(remo, jalon);
    // común 2+1 = 3; total 2+1+1+1 = 5.
    expect(m.similarity).toBe(60);
    expect(m.shared).toEqual(["biceps", "espalda"]);
    expect(m.lost).toEqual(["trapecio"]);
    expect(m.added).toEqual(["antebrazo"]);
  });

  it("otro principal pesa: el secundario no lo compensa", () => {
    const press = ex("press", "pecho", ["triceps"]);
    const fondos = ex("fondos", "triceps", ["pecho"]);
    // común 1+1 = 2; total 2+2 = 4.
    expect(compareMuscles(press, fondos).similarity).toBe(50);
  });
});

describe("rankSubstitutes", () => {
  it("excluye el original y desempata por patrón y equipo", () => {
    const source = ex("remo", "espalda", [], {
      movementPattern: "traccion horizontal",
      equipment: "mancuerna",
    });
    const ranked = rankSubstitutes(source, [
      source,
      ex("a-jalon", "espalda", [], { movementPattern: "traccion vertical" }),
      ex("b-remo-polea", "espalda", [], {
        movementPattern: "traccion horizontal",
        equipment: "polea",
      }),
      ex("c-curl", "biceps"),
    ]);
    expect(ranked.map((m) => m.exercise.id)).toEqual([
      "b-remo-polea",
      "a-jalon",
    ]);
  });
});

describe("rankSubstitutes y los movimientos balísticos", () => {
  it("no cambia un peso muerto por un clean, pero sí un clean por otro", () => {
    const pesoMuerto = ex("Peso muerto", "isquiotibiales", ["gluteos"]);
    const candidatos = [
      ex("One-Arm Kettlebell Clean", "isquiotibiales", ["gluteos"]),
      ex("Romanian Deadlift", "isquiotibiales", ["gluteos"]),
    ];
    expect(
      rankSubstitutes(pesoMuerto, candidatos).map((m) => m.exercise.name),
    ).toEqual(["Romanian Deadlift"]);
    const clean = ex("Hang Clean", "isquiotibiales", ["gluteos"]);
    expect(
      rankSubstitutes(clean, candidatos).map((m) => m.exercise.name),
    ).toContain("One-Arm Kettlebell Clean");
  });

  it("no propone un estiramiento", () => {
    const hip = ex("Hip thrust", "gluteos", ["isquiotibiales"]);
    const candidatos = [
      ex("Assisted lying glutes stretch", "gluteos", ["isquiotibiales"]),
      ex("Bench hip extension", "gluteos", ["isquiotibiales"]),
    ];
    expect(
      rankSubstitutes(hip, candidatos).map((m) => m.exercise.name),
    ).toEqual(["Bench hip extension"]);
  });
});

describe("rankSubstitutes con la función del Método DSF", () => {
  const dsf = (
    id: string,
    primaryMuscle: string,
    dsfFunction: string,
    extra: { dsfProfile?: string; secondaryMuscles?: string[] } = {},
  ) => ({
    ...ex(id, primaryMuscle, extra.secondaryMuscles ?? []),
    dsfFunction,
    dsfSecondary: [],
    dsfProfile: extra.dsfProfile ?? null,
  });

  it("un martillo se cambia por otro de braquial, no por un curl supino", () => {
    const martillo = dsf("Hammer curl", "biceps", "braquial", {
      secondaryMuscles: ["antebrazo"],
    });
    const ranked = rankSubstitutes(martillo, [
      dsf("Preacher curl", "biceps", "biceps", {
        secondaryMuscles: ["antebrazo"],
      }),
      dsf("Cable rope hammer curl", "biceps", "braquial"),
    ]);
    expect(ranked.map((m) => m.exercise.id)).toEqual([
      "Cable rope hammer curl",
      "Preacher curl",
    ]);
    expect(ranked[0]?.sameFunction).toBe(true);
    expect(ranked[1]?.sameFunction).toBe(false);
  });

  it("a igual función, desempata el mismo perfil de resistencia", () => {
    const bayesian = dsf("Bayesian curl", "biceps", "biceps", {
      dsfProfile: "estirado",
    });
    const ranked = rankSubstitutes(bayesian, [
      dsf("A curl en polea", "biceps", "biceps", { dsfProfile: "medio" }),
      dsf("Z curl inclinado", "biceps", "biceps", { dsfProfile: "estirado" }),
    ]);
    expect(ranked[0]?.exercise.id).toBe("Z curl inclinado");
    expect(ranked[0]?.sameProfile).toBe(true);
  });

  it("no propone algo que no es de fuerza", () => {
    const jalon = dsf("Jalón", "espalda", "dorsal");
    const ranked = rankSubstitutes(jalon, [
      dsf("Colgarse de la barra", "espalda", "no_fuerza"),
      dsf("Dominada", "espalda", "dorsal"),
    ]);
    expect(ranked.map((m) => m.exercise.id)).toEqual(["Dominada"]);
  });

  it("sin clasificar en alguno de los dos, mide sólo músculos", () => {
    const remo = ex("remo", "espalda", ["biceps"]);
    const m = compareMuscles(remo, dsf("otro", "espalda", "espalda_grosor"));
    expect(m.sameFunction).toBeNull();
    expect(m.similarity).toBe(67);
  });
});

describe("rankAtLeast", () => {
  const curl = ex("curl", "biceps", ["antebrazo"]);
  const todos = [
    ex("martillo", "biceps", ["antebrazo"]),
    ex("predicador", "biceps"),
    ex("remo", "espalda", ["biceps"]),
    ex("jalon", "espalda", ["biceps", "antebrazo"]),
    ex("muneca", "antebrazo"),
    ex("sentadilla", "cuadriceps", ["gluteos"]),
  ];

  it("si el umbral deja pocas, completa con las de menos parecido", () => {
    const fuertes = rankSubstitutes(curl, todos, { minSimilarity: 60 });
    expect(fuertes.length).toBeLessThan(5);
    const r = rankAtLeast(curl, todos, {
      min: 5,
      limit: 12,
      minSimilarity: 60,
    });
    expect(r).toHaveLength(5);
    // Las que pasan el umbral van primero, en el mismo orden.
    expect(r.slice(0, fuertes.length).map((m) => m.exercise.id)).toEqual(
      fuertes.map((m) => m.exercise.id),
    );
    expect(new Set(r.map((m) => m.exercise.id)).size).toBe(5);
  });

  it("si alcanzan, no agrega nada", () => {
    const r = rankAtLeast(curl, todos, { min: 2, limit: 3, minSimilarity: 1 });
    expect(r.length).toBeLessThanOrEqual(3);
    expect(r.length).toBeGreaterThanOrEqual(2);
  });
});
