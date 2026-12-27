import { describe, expect, it } from "vitest";
import { isTravelPlan, planOrigin } from "./queries";

describe("origen de la rutina", () => {
  it("la del modo viaje no se mezcla con las creadas por IA", () => {
    const travel = { engine: { split: "fb2", travel: true } };
    expect(isTravelPlan(travel)).toBe(true);
    expect(planOrigin("ia", travel)).toBe("viaje");
    // Las de IA de siempre siguen siendo de IA.
    expect(planOrigin("ia", { engine: { split: "fb2" } })).toBe("ia");
    expect(planOrigin("ia", null)).toBe("ia");
    expect(planOrigin("ia")).toBe("ia");
    // La marca solo cuenta en una rutina de IA.
    expect(planOrigin("coach", travel)).toBe("coach");
    expect(planOrigin("manual", travel)).toBe("manual");
    expect(planOrigin(null)).toBe("coach");
  });
});
