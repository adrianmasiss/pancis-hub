import { describe, expect, it } from "vitest";
import {
  needsReferral,
  parseMethodProfile,
  upgradeMethodProfile,
} from "./profile";

/** Un `method_profile` real del formato viejo (Guía de personalización). */
const VIEJO = {
  currentPhase: "deficit",
  macrosTracking: "si",
  sessionMinutes: 60,
  equipment: "gym_completo",
  injuries: "me molesta la rodilla en las zancadas",
  injuryList: ["rodilla"],
  sport: "deporte",
  sportDetail: "pádel 2 veces",
  lagging: "torso_v",
  stepsCommitment: true,
  sleepHours: 7,
  stress: "medio",
  cooking: "meal_prep",
  eatingOut: "a_veces",
  budget: "medio",
  medical: {
    pregnant: false,
    eatingDisorder: false,
    medication: true,
    condition: false,
  },
  answeredAt: "2026-11-25T10:00:00.000Z",
  notes: "entreno en la mañana",
};

describe("formato viejo → formato 2 (sin volver a preguntar)", () => {
  const p = parseMethodProfile(VIEJO);

  it("marca el formato y conserva todo lo viejo", () => {
    expect(p.formatVersion).toBe(2);
    expect(p.sessionMinutes).toBe(60);
    expect(p.notes).toBe("entreno en la mañana");
    expect(p.lagging).toBe("torso_v");
  });

  it("grupo rezagado → prioridades", () => {
    expect(p.priorities).toEqual(["hombros", "espalda"]);
    expect(parseMethodProfile({ lagging: "ninguno" }).priorities).toEqual([]);
    expect(parseMethodProfile({ lagging: "brazos" }).priorities).toEqual([
      "brazos",
    ]);
  });

  it("lesiones → zonas, con el texto como movimientos", () => {
    expect(p.injuryZones).toEqual(["rodilla"]);
    expect(p.injuryMovements).toBe("me molesta la rodilla en las zancadas");
    // Respondió y dejó vacío: «Ninguna».
    expect(
      parseMethodProfile({ injuries: "", answeredAt: "x" }).injuryZones,
    ).toEqual([]);
    // Nunca respondió: sigue sin respuesta.
    expect(parseMethodProfile({}).injuryZones).toBeUndefined();
    // Zonas que la §3.1 no nombra van a «Otra».
    expect(
      parseMethodProfile({ injuryList: ["tobillo", "codo"] }).injuryZones,
    ).toEqual(["otra", "codo"]);
  });

  it("equipo → lugar", () => {
    expect(p.location).toBe("gimnasio");
    expect(parseMethodProfile({ equipment: "mancuernas" }).location).toBe(
      "casa",
    );
  });

  it("seguridad: S1, S2 y S3 se traducen; S4 y S5 se preguntan; un «no» viejo a TCA no responde S6", () => {
    expect(p.safety).toEqual({ s1: false, s2: true, s3: false });
    expect(p.safety?.s4).toBeUndefined();
    expect(p.safety?.s5).toBeUndefined();
    expect(p.safety?.s6).toBeUndefined();
    const tca = parseMethodProfile({ medical: { eatingDisorder: true } });
    expect(tca.safety?.s6).toBe(true);
  });

  it("S6 se vuelve a preguntar una sola vez: respondida, queda", () => {
    // Guardado tras responder: formato 2 con S6 y la casilla vieja todavía ahí.
    const guardado = parseMethodProfile({
      ...VIEJO,
      formatVersion: 2,
      safety: {
        s1: false,
        s2: true,
        s3: false,
        s4: false,
        s5: false,
        s6: false,
      },
    });
    expect(guardado.safety?.s6).toBe(false);
    expect(upgradeMethodProfile(guardado).safety?.s6).toBe(false);
  });

  it("es idempotente y no pisa respuestas nuevas", () => {
    expect(upgradeMethodProfile(p)).toBe(p);
    const nuevo = parseMethodProfile({
      ...VIEJO,
      formatVersion: 2,
      priorities: ["pecho"],
    });
    expect(nuevo.priorities).toEqual(["pecho"]);
  });

  it("sin déficit solo con S3, S6 o diabetes con hipoglucemiantes (§9.2)", () => {
    // Medicación (S2) sin caso especial: plan prudente, no quita el déficit.
    expect(needsReferral(p)).toBe(false);
    expect(needsReferral(parseMethodProfile({ safety: { s4: true } }))).toBe(
      false,
    );
    expect(needsReferral(parseMethodProfile({ safety: { s6: true } }))).toBe(
      true,
    );
    expect(
      needsReferral(
        parseMethodProfile({
          safety: { s2: true },
          medicalConditions: ["diabetes_hipoglucemiantes"],
        }),
      ),
    ).toBe(true);
    expect(
      needsReferral(
        parseMethodProfile({
          safety: {
            s1: false,
            s2: false,
            s3: false,
            s4: false,
            s5: false,
            s6: false,
          },
        }),
      ),
    ).toBe(false);
  });
});
