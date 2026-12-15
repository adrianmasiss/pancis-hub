"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import type { AssistantReply } from "@/features/assistant/types";
import { logWorkoutFromCopilot } from "@/features/training/copilot-log-actions";

const kg = (x: number) =>
  x.toLocaleString("es-ES", { maximumFractionDigits: 1 });

/**
 * El entreno que la persona le contó al copiloto, para registrarlo con un
 * toque (log_workout). Nada se guarda sin «Registrar».
 */
export function WorkoutLogCard({
  log,
  mobile = false,
}: {
  log: NonNullable<AssistantReply["workoutLog"]>;
  mobile?: boolean;
}) {
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");
  const save = async () => {
    setState("saving");
    const r = await logWorkoutFromCopilot({
      exerciseId: log.exerciseId,
      date: log.date,
      sets: log.sets,
    });
    if ("error" in r) {
      toast.error(r.error);
      setState("idle");
      return;
    }
    toast.success(`${log.exerciseName} registrado.`);
    setState("done");
  };
  const detail = log.sets
    .map((s) => (s.weightKg != null ? `${kg(s.weightKg)} kg × ${s.reps}` : `${s.reps} reps`))
    .join(" · ");
  const button = (
    <button
      type="button"
      className={mobile ? "m-btn m-press" : "v11-button"}
      data-variant={mobile ? (state === "done" ? "soft" : "primary") : undefined}
      style={mobile ? { height: 44, padding: "0 18px", flex: "none" } : undefined}
      disabled={state !== "idle"}
      onClick={save}
    >
      {state === "done" ? (
        <Check size={18} aria-label="Registrado" />
      ) : state === "saving" ? (
        "…"
      ) : (
        "Registrar"
      )}
    </button>
  );
  if (mobile)
    return (
      <div className="m-option-card">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="m-list-row-title" style={{ whiteSpace: "normal" }}>
            {log.exerciseName}
          </div>
          <div className="m-list-row-sub m-num">{detail}</div>
        </div>
        {button}
      </div>
    );
  return (
    <div className="border-hairline mt-4 flex items-center gap-3 rounded-xl border p-3">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{log.exerciseName}</p>
        <p className="text-muted-foreground text-[13px] tabular-nums">{detail}</p>
      </div>
      {button}
    </div>
  );
}
