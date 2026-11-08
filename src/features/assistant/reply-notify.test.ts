import { describe, expect, it, vi } from "vitest";
import { notificationBody } from "./reply-notify";
import type { AssistantReply } from "./types";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/push/send", () => ({ sendPushToUser: vi.fn() }));

const reply = (fields: Partial<AssistantReply>) =>
  ({
    observation: "",
    interpretation: "",
    action: "",
    ...fields,
  }) as AssistantReply;

describe("notificationBody", () => {
  it("usa la accion como titular del aviso", () => {
    expect(
      notificationBody(
        reply({ observation: "Vas bien", action: "Come 150 g de pollo" }),
      ),
    ).toBe("Come 150 g de pollo");
  });

  it("sin accion, la observacion", () => {
    expect(notificationBody(reply({ observation: "Vas bien" }))).toBe(
      "Vas bien",
    );
  });

  it("recorta lo largo a 140 caracteres con puntos suspensivos", () => {
    const body = notificationBody(reply({ action: "palabra ".repeat(40) }));
    expect(body.length).toBeLessThanOrEqual(140);
    expect(body.endsWith("…")).toBe(true);
  });
});
