/**
 * Herramientas de plan del copiloto (especificación §8.1): cambiar la
 * rutina, recalcular el plan y registrar comida o entreno. Ninguna escribe
 * el cambio: devuelven una propuesta con el antes y el después, ya pasada
 * por el validador único (§9.1), y la persona confirma en pantalla.
 *
 * La excepción documentada es `propose_routine_change`: guarda la propuesta
 * ABIERTA en el chat de la rutina (no la aplica), para que la persona la vea
 * con su tarjeta y la confirme allí.
 *
 * SERVER-ONLY.
 */
import { createClient } from "@/lib/supabase/server";
import type { RoutineOp } from "@/features/method/lib/routine-edit";
import { getTargetRecalculation } from "@/features/settings/target-recalculation";
import {
  loadRoutine,
  proposeRoutineOps,
  routineCatalog,
} from "@/features/training/routine-chat";
import { checkRoutine } from "@/features/method/lib/routine";
import {
  validateHardLimits,
  type LimitViolation,
} from "@/features/method/lib/hard-limits";
import { snapshotForCheck } from "@/features/method/lib/routine-edit";
import { trainingCandidate } from "@/features/method/lib/routine";
import { loadLimitsContext } from "@/features/method/limits";
import { findCatalogExercise } from "./catalog";
import reglas from "@/features/method/reglas.json";

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export type RoutineChangeInput = {
  op: "series" | "reps" | "reemplazar" | "agregar" | "quitar" | "quitar_dia";
  /** Día de la rutina, desde 1 como lo dice la persona. */
  dia: number;
  ejercicio?: string;
  por?: string;
  series?: number;
  repsMin?: number;
  repsMax?: number;
};

const limitText = (v: LimitViolation[]) =>
  v.map((x) => ({ regla: x.rule, bloquea: x.blocking, texto: x.text, alternativa: x.alternative }));

async function activePlanId(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workout_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("active", true)
    .is("deleted_at", null)
    .maybeSingle();
  return { supabase, planId: data?.id ?? null };
}

/** propose_routine_change: la rutina completa, con el antes y el después. */
export async function proposeRoutineChange(
  userId: string,
  cambios: RoutineChangeInput[],
  porque: string | undefined,
) {
  const { supabase, planId } = await activePlanId(userId);
  if (!planId) return { error: "No tienes una rutina activa." };
  const [before, catalog] = await Promise.all([
    loadRoutine(supabase, userId, planId),
    routineCatalog(),
  ]);
  if (!before) return { error: "No encontramos tu rutina." };
  const all = [...catalog.values()];
  const byName = (name: string, pool: { id: string; name: string }[]) => {
    const n = plain(name);
    return (
      pool.find((e) => plain(e.name) === n) ??
      pool.find((e) => plain(e.name).includes(n) || n.includes(plain(e.name)))
    );
  };
  const errors: string[] = [];
  const ops: RoutineOp[] = [];
  for (const c of cambios) {
    const day = before.days[c.dia - 1];
    if (!day) {
      errors.push(`Tu rutina no tiene día ${c.dia}.`);
      continue;
    }
    if (c.op === "quitar_dia") {
      ops.push({ op: "quitar_dia", dia: day.dayIndex });
      continue;
    }
    const inDay = day.exercises.map((e) => ({
      id: e.exerciseId,
      name: e.exerciseName,
    }));
    const ex = c.ejercicio
      ? c.op === "agregar"
        ? byName(c.ejercicio, all)
        : byName(c.ejercicio, inDay)
      : undefined;
    if (!ex) {
      errors.push(`No encontré «${c.ejercicio ?? ""}» en el día ${c.dia}.`);
      continue;
    }
    if (c.op === "series" && c.series)
      ops.push({ op: "series", dia: day.dayIndex, ejercicio: ex.id, series: c.series });
    else if (c.op === "reps" && c.repsMin && c.repsMax)
      ops.push({
        op: "reps",
        dia: day.dayIndex,
        ejercicio: ex.id,
        min: c.repsMin,
        max: c.repsMax,
      });
    else if (c.op === "quitar")
      ops.push({ op: "quitar", dia: day.dayIndex, ejercicio: ex.id });
    else if (c.op === "agregar")
      ops.push({
        op: "agregar",
        dia: day.dayIndex,
        ejercicio: ex.id,
        series: c.series ?? reglas.valores.series_por_ejercicio.base,
        repsMin: c.repsMin,
        repsMax: c.repsMax,
      });
    else if (c.op === "reemplazar") {
      const por = c.por ? byName(c.por, all) : undefined;
      if (!por) {
        errors.push(`No encontré «${c.por ?? ""}» en el catálogo.`);
        continue;
      }
      ops.push({ op: "reemplazar", dia: day.dayIndex, ejercicio: ex.id, por: por.id });
    } else errors.push(`Falta un dato para «${c.op}».`);
  }
  if (!ops.length) return { error: errors.join(" ") || "No hay cambios." };
  const view = await proposeRoutineOps(
    supabase,
    userId,
    planId,
    ops,
    porque ?? null,
    "copiloto",
  );
  if ("error" in view) return view;
  return {
    estado: "propuesta_abierta",
    loAplica:
      "La persona la ve con su antes y después y la confirma en el chat de la rutina (/entrenamiento/chat). Tú NO la aplicaste.",
    nivel:
      view.level === "guardarrail"
        ? "choca con un límite de seguridad: NO se puede aplicar; ofrece la alternativa"
        : view.level === "fuera"
          ? "fuera del método (se puede aplicar, queda marcada)"
          : "dentro del método",
    cambios: view.diff,
    seriesPorSemana: view.volume,
    dias: { antes: view.daysBefore, despues: view.daysAfter },
    limites: view.limits,
    listaDelMetodo: view.failed,
    noEncontrados: errors,
  };
}

/** recalculate_plan: dieta (objetivos) o rutina (validación con el motor). */
export async function recalculatePlan(userId: string, tipo: "dieta" | "rutina") {
  if (tipo === "dieta") {
    const r = await getTargetRecalculation(userId);
    if (!r)
      return {
        estado: "sin_cambios",
        nota: "Tus objetivos siguen correspondiendo a tus datos de hoy (o los pusiste a mano): no hay nada que recalcular.",
      };
    const d = r.drift;
    const row = (k: keyof typeof d) =>
      typeof d[k] === "object" ? { antes: d[k].from, despues: d[k].to } : null;
    return {
      estado: "propuesta",
      loAplica:
        "La persona la confirma en Configuración, en la tarjeta «Actualizar objetivos». Tú NO la aplicaste.",
      fase: r.decision.phase,
      porQue: r.decision.reason,
      avisos: r.decision.notes,
      antesYDespues: {
        kcal: row("calories"),
        proteinaG: row("proteinG"),
        carbohidratosG: row("carbohydrateG"),
        grasaG: row("fatG"),
      },
      limites: limitText(r.method.hardLimits.violations),
    };
  }
  const { supabase, planId } = await activePlanId(userId);
  if (!planId) return { error: "No tienes una rutina activa." };
  const [before, catalog, ctx] = await Promise.all([
    loadRoutine(supabase, userId, planId),
    routineCatalog(),
    loadLimitsContext(supabase, userId),
  ]);
  if (!before) return { error: "No encontramos tu rutina." };
  const days = snapshotForCheck(before, catalog);
  const checks = checkRoutine(days);
  const limits = validateHardLimits({
    person: { ...ctx.limits, floorKcal: ctx.minKcal ?? null },
    training: trainingCandidate(days),
  }).violations;
  return {
    estado: "revision",
    loAplica:
      "Para una rutina nueva con el motor del método, la persona la genera en Entrenamiento («Armar rutina»): la nueva queda aparte y la actual se conserva. Para ajustar esta, usa propose_routine_change.",
    listaDelMetodo: checks.filter((c) => !c.ok),
    limites: limitText(limits),
  };
}

/** log_food: valida los alimentos y devuelve la opción para «Usar». */
export async function logFood(items: { foodId: string; gramos: number }[]) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("foods")
    .select("id, name, calories, protein_g")
    .in(
      "id",
      items.map((i) => i.foodId),
    )
    .is("deleted_at", null);
  const found = new Map((data ?? []).map((f) => [f.id, f]));
  const ok = items.filter((i) => found.has(i.foodId));
  if (!ok.length)
    return { error: "Esos alimentos no están en la biblioteca: búscalos con search_foods." };
  return {
    estado: "pendiente_de_confirmar",
    loAplica:
      "Pon estos alimentos en «options»: la persona los suma a hoy con «Usar». Tú NO los registraste.",
    alimentos: ok.map((i) => {
      const f = found.get(i.foodId)!;
      return {
        foodId: f.id,
        nombre: f.name,
        gramos: Math.round(i.gramos),
        kcal: Math.round((Number(f.calories) * i.gramos) / 100),
      };
    }),
  };
}

export type PendingWorkout = {
  exerciseId: string;
  exerciseName: string;
  sets: { weightKg: number | null; reps: number }[];
};

/** log_workout: el ejercicio del catálogo y las series, para confirmar. */
export async function logWorkout(
  exerciseName: string,
  series: { pesoKg?: number; reps: number }[],
): Promise<PendingWorkout | { error: string }> {
  const ex = await findCatalogExercise(exerciseName);
  if (!ex) return { error: "Ese ejercicio no está en el catálogo." };
  return {
    exerciseId: ex.id,
    exerciseName: ex.name,
    sets: series.map((s) => ({ weightKg: s.pesoKg ?? null, reps: s.reps })),
  };
}
