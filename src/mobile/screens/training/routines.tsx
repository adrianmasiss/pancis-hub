"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  FileUp,
  ListChecks,
  MessageCircleQuestion,
  Pencil,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { setActivePlan } from "@/features/training/actions";
import type {
  PlanDayView,
  PlanOrigin,
  PlanSummary,
} from "@/features/training/queries";
import { triggerHaptic } from "@/lib/haptics";
import { Fab } from "@/mobile/ui/fab";
import { Haptic } from "@/mobile/ui/haptic";
import { Sheet } from "@/mobile/ui/sheet";
import { DayList } from "./active-routine";
import { askHref } from "./ask";
import "./guide.css";

const GRUPOS: { origin: PlanOrigin; label: string; filtro: string }[] = [
  { origin: "coach", label: "Del coach", filtro: "Del coach" },
  { origin: "ia", label: "Creadas con IA", filtro: "Con IA" },
  { origin: "manual", label: "Creadas por ti", filtro: "Tuyas" },
  // Modo viaje (VIAJE-01): aparte, solo si hay.
  { origin: "viaje", label: "Modo viaje", filtro: "Viaje" },
];

/**
 * Rutinas: las del coach y las creadas por IA, cada grupo con su rotulo y la
 * activa primero; arriba se puede ver solo uno. Tocar una la despliega ahi
 * mismo con sus dias y ejercicios. Agregar (importar o crear con IA) va por
 * el «+».
 */
export function Routines({
  plans,
  planDays,
  images,
  todayDayId,
  aiEnabled,
}: {
  plans: PlanSummary[];
  planDays: Record<string, PlanDayView[]>;
  images: Record<string, string>;
  todayDayId: string | null;
  aiEnabled: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<PlanSummary | null>(null);
  const [filtro, setFiltro] = useState<PlanOrigin | null>(null);
  const [pending, startTransition] = useTransition();
  const grupos = GRUPOS.map((g) => ({
    ...g,
    plans: plans
      .filter((p) => p.origin === g.origin)
      .sort((a, b) => Number(b.active) - Number(a.active)),
  })).filter((g) => g.plans.length > 0);
  const visibles = grupos.filter((g) => !filtro || g.origin === filtro);

  const activate = (plan: PlanSummary) =>
    startTransition(async () => {
      const result = await setActivePlan({ planId: plan.id });
      setConfirm(null);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      triggerHaptic("success");
      toast.success(`${plan.name} es tu rutina activa.`);
      router.refresh();
    });

  return (
    <div className="m-body m-stagger">
      {grupos.length > 1 && (
        <div
          className="m-row m-routine-filters"
          role="group"
          aria-label="Ver rutinas"
        >
          {[{ origin: null, filtro: "Todas" }, ...GRUPOS].map((g) => (
            <button
              key={g.filtro}
              type="button"
              className="m-filter m-press"
              aria-pressed={filtro === g.origin}
              onClick={() => {
                triggerHaptic("selection");
                setFiltro(g.origin);
              }}
            >
              <Haptic />
              {g.filtro}
            </button>
          ))}
        </div>
      )}
      {plans.length === 0 && (
        <p className="m-sub">
          Aún no tienes rutinas. Toca «+» para importar la de tu coach, crear
          una con IA o armarla a mano con la guía del método.
        </p>
      )}
      {visibles.map((g) => (
        <section
          key={g.origin}
          className="m-routine-group"
          aria-labelledby={`m-routines-${g.origin}`}
        >
          <h2 id={`m-routines-${g.origin}`} className="m-routine-group-title">
            {g.label}
            <span className="m-routine-group-count m-num">
              {g.plans.length}
            </span>
          </h2>
          {g.plans.map((plan) => {
            const abierta = open === plan.id;
            return (
              <section
                key={plan.id}
                className="m-routine"
                data-active={plan.active ? "" : undefined}
                data-open={abierta ? "" : undefined}
                aria-label={plan.name}
              >
                <button
                  type="button"
                  className="m-routine-head m-press"
                  aria-expanded={abierta}
                  aria-controls={`m-plan-${plan.id}`}
                  onClick={() => setOpen(abierta ? null : plan.id)}
                >
                  {/* El origen lo dice el rotulo del grupo. */}
                  <span className="m-row" style={{ gap: 8 }}>
                    <span
                      className="m-card-title"
                      style={{ fontSize: 20, flex: 1 }}
                    >
                      {plan.name}
                    </span>
                    {plan.active && (
                      <span className="m-eyebrow" data-tone="accent">
                        Activa
                      </span>
                    )}
                  </span>
                  <span className="m-row" style={{ gap: 8 }}>
                    <span className="m-sub" style={{ flex: 1 }}>
                      {[
                        `${plan.dayCount} ${plan.dayCount === 1 ? "día" : "días"}`,
                        plan.objective,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <ChevronDown
                      className="m-chevron m-disclosure-chevron"
                      size={18}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                <div
                  id={`m-plan-${plan.id}`}
                  className="m-disclosure-body"
                  inert={!abierta}
                >
                  <div>
                    <DayList
                      days={planDays[plan.id] ?? []}
                      images={images}
                      askPlanId={plan.id}
                      askBack="/entrenamiento?vista=rutinas"
                      openDay={openDay}
                      onToggle={(id) => setOpenDay(openDay === id ? null : id)}
                      todayDayId={plan.active ? todayDayId : null}
                    />
                    <div className="m-row" style={{ gap: 8, marginTop: 10 }}>
                      {!plan.active && (
                        <button
                          type="button"
                          className="m-btn m-press"
                          data-variant="primary"
                          disabled={pending}
                          onClick={() => setConfirm(plan)}
                          style={{ flex: 1 }}
                        >
                          Usar esta rutina
                        </button>
                      )}
                      <Link
                        href={`/entrenamiento/rutinas/${plan.id}`}
                        className="m-btn m-press"
                        style={{ flex: plan.active ? 1 : undefined }}
                      >
                        <Pencil size={15} aria-hidden="true" />
                        Editar
                      </Link>
                      <Link
                        href={askHref({
                          planId: plan.id,
                          back: "/entrenamiento?vista=rutinas",
                        })}
                        className="m-btn m-press"
                        aria-label={`Preguntar a la IA sobre ${plan.name}`}
                      >
                        <MessageCircleQuestion size={15} aria-hidden="true" />
                        Preguntar a la IA
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </section>
      ))}

      <Fab
        label="Agregar rutina"
        actions={[
          {
            label: "Importar del coach",
            sub: aiEnabled
              ? "PDF o foto. La IA lee ejercicios, series, reps y RIR."
              : "PDF o texto: ejercicios, series, reps y RIR.",
            icon: FileUp,
            href: "/entrenamiento?vista=rutinas&paso=importar",
          },
          {
            label: "Crear con IA",
            sub: "Responde un cuestionario corto y la IA la arma.",
            icon: Sparkles,
            href: "/entrenamiento?vista=rutinas&paso=ia",
            disabled: !aiEnabled,
          },
          {
            label: "Armar a mano",
            sub: "Elige cada ejercicio; la guía del método te muestra qué cubres.",
            icon: ListChecks,
            href: "/entrenamiento?vista=rutinas&paso=manual",
          },
        ]}
      />

      <Sheet
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm ? `¿Usar «${confirm.name}»?` : ""}
        description="Pasa a ser tu rutina activa: es la que verás en Hoy y la que propone el entreno de cada día. La otra no se borra."
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={pending}
          onClick={() => confirm && activate(confirm)}
        >
          {pending ? "Cambiando…" : "Usar esta rutina"}
        </button>
        <button
          type="button"
          className="m-btn"
          data-variant="ghost"
          data-block=""
          onClick={() => setConfirm(null)}
        >
          Cancelar
        </button>
      </Sheet>
    </div>
  );
}
