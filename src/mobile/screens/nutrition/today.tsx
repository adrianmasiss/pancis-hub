"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Reorder, useDragControls } from "motion/react";
import {
  Copy,
  Dumbbell,
  Lightbulb,
  FileDown,
  MessageCircle,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { logDietTemplateMeal } from "@/features/dashboard/actions";
import { deleteMeal, updateMealTime } from "@/features/nutrition/actions";
import { setMealTimeForDay } from "@/features/nutrition/meal-time-actions";
import type { DayPlan, MealView } from "@/features/nutrition/queries";
import type {
  DietTemplateMealView,
  DietTemplateView,
} from "@/features/dashboard/queries";
import {
  consumedTotals,
  isMealConsumed,
} from "@/features/nutrition/lib/day-overview";
import { Bar } from "@/mobile/ui/display";
import { Fab } from "@/mobile/ui/fab";
import { Haptic } from "@/mobile/ui/haptic";
import { useLongPressDrag } from "@/mobile/ui/use-long-press-drag";
import { ADD_FOOD_OPTIONS } from "./add-food-options";
import { ExtraSheet } from "./extra-sheet";
import { LooseMeal, PlanMeal } from "./plan-meal";
import { WaterCard } from "./water";
import { fromMinutes, toMinutes } from "./day-sheets";
import type { TrainingAdjustment } from "@/mobile/training-adjustment";
import { MACROS, addMacros, gramos, kcal, mealLabel } from "./format";

/** Una fila del dia: comida del plan o comida suelta, ordenadas por hora. */
type Entry =
  | {
      key: string;
      kind: "plan";
      meal: DietTemplateMealView;
      time: string | null;
    }
  | { key: string; kind: "suelta"; meal: MealView; time: string | null };

/**
 * La hora que le toca a una comida al soltarla entre otras dos: el punto
 * medio, redondeado a cinco minutos si cabe. Sin vecina antes o despues,
 * media hora antes o despues de la que queda al lado.
 */
export function timeBetween(
  prev: string | null,
  next: string | null,
): string | null {
  if (prev === null && next === null) return null;
  if (prev === null) return fromMinutes(Math.max(0, toMinutes(next!) - 30));
  if (next === null)
    return fromMinutes(Math.min(23 * 60 + 55, toMinutes(prev) + 30));
  const a = toMinutes(prev);
  const b = toMinutes(next);
  if (b - a < 2) return prev;
  const mid = (a + b) / 2;
  const redondo = Math.round(mid / 5) * 5;
  return fromMinutes(redondo > a && redondo < b ? redondo : Math.floor(mid));
}

/**
 * Nutricion · Hoy: las kcal restantes con los cuatro macros, el agua y el
 * plan de comidas con su foto, su hora y su check. Marcar o desmarcar recalcula
 * todo al instante; el servidor lo confirma detras. Las comidas se reordenan
 * manteniendolas presionadas: eso les da otra hora, solo hoy.
 */
export function NutritionToday({
  day,
  diet,
  date,
  today,
  moved = {},
  adjustment = null,
}: {
  day: DayPlan;
  diet: DietTemplateView | null;
  date: string;
  today: string;
  /** Comidas movidas de hora solo hoy → hora del plan. */
  moved?: Record<string, string>;
  /** Kcal extra por el entreno de hoy (ajuste encendido en Perfil). */
  adjustment?: TrainingAdjustment | null;
}) {
  const router = useRouter();
  const meals = diet?.meals ?? [];
  const [, startTransition] = useTransition();
  const [newOpen, setNewOpen] = useState(false);
  /* Una comida abierta a la vez. */
  const [openMeal, setOpenMeal] = useState<string | null>(null);

  /* Lo marcado y desmarcado se ve antes de que responda el servidor. */
  const [overrides, setOverride] = useOptimistic(
    {} as Record<string, boolean>,
    (state, [id, value]: [string, boolean]) => ({ ...state, [id]: value }),
  );
  /* La hora nueva al soltar una comida, mientras el servidor confirma. */
  const [times, setTime] = useOptimistic(
    {} as Record<string, string>,
    (state, [key, hhmm]: [string, string]) => ({ ...state, [key]: hhmm }),
  );
  const loggedOf = (templateMealId: string) =>
    day.meals.find((m) => m.sourceTemplateMealId === templateMealId);
  const isDone = (id: string, base: boolean) => overrides[id] ?? base;

  let consumed = consumedTotals(day.meals);
  for (const meal of meals) {
    const now = isDone(meal.id, meal.loggedToday);
    if (now && !meal.loggedToday) consumed = addMacros(consumed, meal.totals);
    if (!now && meal.loggedToday) {
      const logged = loggedOf(meal.id);
      if (logged) consumed = addMacros(consumed, logged.totals, -1);
    }
  }

  const baseTarget = day.targets?.calories ?? diet?.targetCalories ?? null;
  const target =
    baseTarget !== null ? baseTarget + (adjustment?.kcal ?? 0) : null;
  const restantes =
    target !== null ? Math.max(0, target - consumed.calories) : null;
  const targets = day.targets;

  const toggle = (mealId: string, done: boolean) =>
    startTransition(async () => {
      setOverride([mealId, !done]);
      if (!done) {
        const result = await logDietTemplateMeal({
          templateMealId: mealId,
          date,
        });
        if ("error" in result) toast.error(result.error);
      } else {
        const logged = loggedOf(mealId);
        if (!logged) return;
        const result = await deleteMeal({ mealId: logged.id });
        if ("error" in result) toast.error(result.error);
      }
    });

  const ensureLogged = async (mealId: string) => {
    const logged = loggedOf(mealId);
    if (logged) return logged.id;
    const r = await logDietTemplateMeal({ templateMealId: mealId, date });
    if ("error" in r) {
      toast.error(r.error);
      return null;
    }
    return r.mealId ?? null;
  };

  const extrasOf = (templateMealId: string) =>
    day.meals.filter((m) => m.extraOfTemplateMealId === templateMealId);
  const loose = day.meals.filter(
    (m) => !m.sourceTemplateMealId && !m.extraOfTemplateMealId,
  );

  /* Orden por hora dentro de cada grupo: plan y comidas independientes. */
  const entries: Entry[] = [
    ...meals.map((meal) => ({
      key: `p:${meal.id}`,
      kind: "plan" as const,
      meal,
      time: meal.scheduledTime?.slice(0, 5) ?? null,
    })),
    ...loose.map((meal) => ({
      key: `s:${meal.id}`,
      kind: "suelta" as const,
      meal,
      time: meal.scheduledTime?.slice(0, 5) ?? null,
    })),
  ]
    .map((e) => ({ ...e, time: times[e.key] ?? e.time }))
    .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
  const byKey = new Map(entries.map((e) => [e.key, e]));

  /* Orden local mientras se arrastra; vuelve al del servidor cuando cambia. */
  const firma = entries.map((e) => e.key).join("|");
  const [local, setLocal] = useState({
    firma,
    order: entries.map((e) => e.key),
  });
  if (local.firma !== firma)
    setLocal({ firma, order: entries.map((e) => e.key) });
  const order = local.order.filter((k) => byKey.has(k));
  /* El orden al levantar y el ultimo al mover: soltar sin cambiar de lugar
     no debe cambiar la hora. */
  const drag = useRef({ start: "", now: order });

  const drop = (key: string) => {
    const kind = byKey.get(key)?.kind;
    const now = drag.current.now.filter((k) => byKey.get(k)?.kind === kind);
    if (drag.current.now.join("|") === drag.current.start) return;
    const i = now.indexOf(key);
    const timeOf = (k: string | undefined) =>
      k === undefined ? null : (byKey.get(k)?.time ?? null);
    const prev = now.slice(0, i).reverse().map(timeOf).find(Boolean) ?? null;
    const next =
      now
        .slice(i + 1)
        .map(timeOf)
        .find(Boolean) ?? null;
    const entry = byKey.get(key);
    const hora = timeBetween(prev, next);
    if (!entry || !hora || hora === entry.time) return;
    startTransition(async () => {
      setTime([key, hora]);
      const r =
        entry.kind === "plan"
          ? await setMealTimeForDay({
              templateMealId: entry.meal.id,
              date,
              time: hora,
            })
          : await updateMealTime({
              mealId: entry.meal.id,
              scheduledTime: hora,
            });
      if ("error" in r && r.error) {
        toast.error(r.error);
        return;
      }
      toast.success(
        entry.kind === "plan" ? `Hoy a las ${hora}.` : `A las ${hora}.`,
      );
      router.refresh();
    });
  };

  return (
    <div className="m-body m-stagger">
      {/* Resumen: lo que queda al frente, una barra con lo comido y los
          cuatro macros en cuadricula. */}
      <section
        className="m-card m-nutri-sum"
        data-glow=""
        aria-label="Resumen del día"
        data-numeros=""
      >
        <div className="m-nutri-sum-big">
          <span className="m-num">
            {restantes !== null ? kcal(restantes) : "—"}
          </span>
          <small>kcal restantes</small>
        </div>
        <Bar
          value={target ? consumed.calories / target : 0}
          color="var(--m-accent)"
        />
        <div className="m-nutri-sum-foot">
          <span>
            <strong className="m-num">{kcal(consumed.calories)}</strong>{" "}
            consumidas
          </span>
          <span>
            Meta{" "}
            <strong className="m-num">
              {target !== null ? kcal(target) : "—"}
            </strong>
            {target !== null && " kcal"}
          </span>
        </div>

        <dl className="m-nutri-sum-macros">
          {MACROS.map((m) => {
            const value = consumed[m.key];
            const goal = targets?.[m.key] ?? null;
            return (
              <div key={m.key} className="m-nutri-sum-macro">
                <dt>
                  <span
                    className="m-dot"
                    style={{ background: m.color }}
                    aria-hidden="true"
                  />
                  {m.label}
                </dt>
                <dd className="m-nutri-sum-value m-num">
                  <strong>{gramos(value)}</strong>
                  <small>{goal ? ` / ${gramos(goal)} g` : " g"}</small>
                </dd>
                <dd className="m-nutri-sum-bar">
                  <Bar value={goal ? value / goal : 0} color={m.color} />
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      <section
        className="m-card"
        data-solo-sin-numeros=""
        aria-label="Tus hábitos de hoy"
      >
        <span className="m-eyebrow">Tus hábitos de hoy</span>
        <p className="m-sheet-text">
          En cada comida: una palma de proteína, un puño de carbohidrato, medio
          plato de verduras y un pulgar de grasa.
        </p>
      </section>

      <section className="m-card" aria-label="Agua">
        <WaterCard date={date} ml={day.waterMl} targetMl={day.waterMlTarget} />
      </section>

      {adjustment && (
        <div className="m-notice m-adjust" role="note">
          <Dumbbell size={18} aria-hidden="true" style={{ flex: "none" }} />
          <span>
            <strong>
              {adjustment.basis === "hecho" ? "Hoy entrenaste" : "Hoy entrenas"}
              {adjustment.dayName ? ` ${adjustment.dayName}` : ""}.
            </strong>{" "}
            Tu meta sube {kcal(adjustment.kcal)} kcal por el entreno.
          </span>
        </div>
      )}

      <section className="m-stack" aria-labelledby="m-plan-title">
        <div className="m-row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 id="m-plan-title" className="m-section">
              Plan de comidas
            </h2>
            {meals.length > 0 && (
              <p className="m-plan-sum">
                <strong className="m-num">
                  {kcal(meals.reduce((t, m) => t + m.totals.calories, 0))}
                </strong>{" "}
                kcal ·{" "}
                <strong className="m-num">
                  {meals.filter((m) => isDone(m.id, m.loggedToday)).length}
                </strong>{" "}
                de {meals.length} hechas
              </p>
            )}
          </div>
          <div className="m-row" style={{ gap: 8 }}>
            {meals.length > 0 && (
              <Link
                href="/nutricion/chat"
                className="m-plan-copy m-press"
                aria-label="Chat del plan: preguntar o pedir cambios"
              >
                <Haptic />
                <MessageCircle size={14} aria-hidden="true" />
                Chat
              </Link>
            )}
            {meals.length > 0 && (
              <Link
                href="/nutricion/pdf"
                className="m-plan-copy m-press"
                aria-label="Exportar el plan en PDF"
              >
                <Haptic />
                <FileDown size={14} aria-hidden="true" />
                PDF
              </Link>
            )}
            <Link
              href="/nutricion?vista=historial&copiar=1"
              className="m-plan-copy m-press"
              aria-label="Copiar el plan de otro día"
            >
              <Haptic />
              <Copy size={14} aria-hidden="true" />
              Copiar día
            </Link>
          </div>
        </div>
        {meals.length === 0 && (
          <div className="m-card" data-size="sm">
            <p className="m-sheet-text">
              Aún no tienes un plan activo. Sube el de tu nutricionista (PDF o
              foto), ármalo con el Método AMS o registra lo que comas con el
              «+».
            </p>
            <Link
              href="/nutricion/dieta"
              className="m-btn m-press"
              data-variant="primary"
            >
              Subir plan de nutrición
            </Link>
            <Link href="/nutricion/generar" className="m-btn m-press">
              Armarlo con el Método AMS
            </Link>
          </div>
        )}
        {(["plan", "suelta"] as const).map((kind) => {
          const groupOrder = order.filter(
            (key) => byKey.get(key)?.kind === kind,
          );
          if (!groupOrder.length) return null;
          return (
            <section
              key={kind}
              className="m-stack"
              aria-label={
                kind === "plan" ? "Comidas del plan" : "Fuera del plan"
              }
            >
              {kind === "suelta" && (
                <div className="m-off-plan-heading">
                  <h2 className="m-section">Fuera del plan</h2>
                  <p className="m-sub">
                    Comidas independientes que también cuentan en tu día.
                  </p>
                </div>
              )}
              <Reorder.Group
                as="ul"
                axis="y"
                values={groupOrder}
                onReorder={(o) => {
                  let index = 0;
                  const next = order.map((key) =>
                    byKey.get(key)?.kind === kind ? o[index++]! : key,
                  );
                  drag.current.now = next;
                  setLocal((s) => ({ ...s, order: next }));
                }}
                className="m-day-list"
              >
                {groupOrder.map((key) => {
                  const entry = byKey.get(key)!;
                  return (
                    <DayItem
                      key={key}
                      value={key}
                      onLift={() =>
                        (drag.current = { start: order.join("|"), now: order })
                      }
                      onDrop={() => drop(key)}
                    >
                      {(longPress) =>
                        entry.kind === "plan" ? (
                          <PlanMeal
                            meal={
                              times[key]
                                ? {
                                    ...entry.meal,
                                    scheduledTime: `${times[key]}:00`,
                                  }
                                : entry.meal
                            }
                            date={date}
                            today={today}
                            open={openMeal === key}
                            onOpenChange={(o) => setOpenMeal(o ? key : null)}
                            done={isDone(entry.meal.id, entry.meal.loggedToday)}
                            canToggle={
                              entry.meal.items.some((i) => !i.omitted) &&
                              !(
                                entry.meal.loggedToday &&
                                !loggedOf(entry.meal.id)
                              )
                            }
                            onToggle={() =>
                              toggle(
                                entry.meal.id,
                                isDone(entry.meal.id, entry.meal.loggedToday),
                              )
                            }
                            movedFrom={
                              moved[entry.meal.id] ??
                              (times[key]
                                ? (entry.meal.scheduledTime?.slice(0, 5) ?? "")
                                : undefined)
                            }
                            logged={loggedOf(entry.meal.id)}
                            extras={extrasOf(entry.meal.id)}
                            ensureLogged={() => ensureLogged(entry.meal.id)}
                            longPress={longPress}
                            targets={targets}
                          />
                        ) : (
                          <LooseMeal
                            meal={
                              times[key]
                                ? {
                                    ...entry.meal,
                                    scheduledTime: `${times[key]}:00`,
                                  }
                                : entry.meal
                            }
                            date={date}
                            open={openMeal === key}
                            onOpenChange={(o) => setOpenMeal(o ? key : null)}
                            longPress={longPress}
                            targets={targets}
                          />
                        )
                      }
                    </DayItem>
                  );
                })}
              </Reorder.Group>
            </section>
          );
        })}
        <button
          type="button"
          className="m-add-meal m-press"
          onClick={() => setNewOpen(true)}
        >
          <Haptic />
          <Plus size={16} aria-hidden="true" />
          Agregar comida
        </button>
        {entries.length > 1 && (
          <p className="m-ing-hint" style={{ textAlign: "center" }}>
            Mantén presionada una comida para moverla de hora.
          </p>
        )}
      </section>

      <Link
        href={`/asistente?q=${encodeURIComponent(
          restantes !== null
            ? `¿Qué como? Me quedan ${kcal(restantes)} kcal hoy.`
            : "¿Qué como hoy?",
        )}`}
        className="m-btn m-press"
        data-block=""
      >
        <Lightbulb size={16} aria-hidden="true" />
        ¿Qué como?
      </Link>

      <Fab
        label="Agregar comida al día"
        actions={[
          {
            label: "Buscar alimento",
            sub: "Elige de tu biblioteca para este día.",
            icon: Search,
            onClick: () => setNewOpen(true),
          },
          ...ADD_FOOD_OPTIONS,
        ]}
      />
      <ExtraSheet
        open={newOpen}
        onOpenChange={setNewOpen}
        date={date}
        destino={{ kind: "nueva" }}
        completedMeals={meals
          .filter((meal) => {
            const logged = loggedOf(meal.id);
            return logged && isMealConsumed(logged.status);
          })
          .map((meal) => ({
            templateMealId: meal.id,
            mealName: mealLabel(meal.mealType, meal.name),
            time: meal.scheduledTime,
          }))}
      />
    </div>
  );
}

/** Una fila arrastrable del dia: se levanta tras mantenerla presionada. */
function DayItem({
  value,
  onLift,
  onDrop,
  children,
}: {
  value: string;
  onLift: () => void;
  onDrop: () => void;
  children: (longPress: ReturnType<typeof useLongPressDrag>) => React.ReactNode;
}) {
  const controls = useDragControls();
  const longPress = useLongPressDrag(controls);
  return (
    <Reorder.Item
      as="li"
      value={value}
      dragListener={false}
      dragControls={controls}
      className="m-day-item"
      whileDrag={{ scale: 1.02, zIndex: 5 }}
      onDragStart={onLift}
      onDragEnd={onDrop}
    >
      {children(longPress)}
    </Reorder.Item>
  );
}
