"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  getRoutineJob,
  markRoutineJobSeen,
} from "@/features/training/generate-actions";
import { progressFor } from "@/features/training/lib/generation-job";
import {
  getRoutineState,
  setRoutineJob,
  setRoutinePoke,
  useRoutineJob,
} from "./job-store";

export const GENERATING_HREF = "/entrenamiento/generando";
const POLL_MS = 3_000;

/**
 * Vigila la rutina que se está generando en toda la app:
 *
 * - Pregunta su etapa cada 3 s mientras corre (y al volver a la pestaña).
 * - Muestra una píldora flotante con el avance si la pantalla de avance no
 *   está abierta; tocarla lleva a ella.
 * - Al terminar, si nadie la está viendo, avisa con un aviso de la app con
 *   «Ver rutina». Si la persona salió de la app (pestaña oculta), pide el
 *   push con `sendBeacon` a /api/rutina/avisar.
 */
export function RoutineJobWatcher() {
  const router = useRouter();
  const { job, t0, viewing } = useRoutineJob();
  const lastStatus = useRef<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    const tick = async () => {
      clearTimeout(timer);
      const next = await getRoutineJob().catch(() => undefined);
      if (!alive || next === undefined) return;
      setRoutineJob(next);
      if (next?.status === "en_curso") timer = setTimeout(tick, POLL_MS);
    };
    setRoutinePoke(() => void tick());
    void tick();
    const onVisible = () => {
      const current = getRoutineState().job;
      if (document.visibilityState === "visible") void tick();
      else if (current?.status === "en_curso")
        navigator.sendBeacon?.(
          "/api/rutina/avisar",
          new Blob([JSON.stringify({ jobId: current.id })], {
            type: "application/json",
          }),
        );
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearTimeout(timer);
      setRoutinePoke(null);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // El resultado, una sola vez, si la pantalla de avance no lo muestra.
  useEffect(() => {
    if (!job) return;
    const key = `${job.id}:${job.status}`;
    if (lastStatus.current === key) return;
    lastStatus.current = key;
    if (job.status === "en_curso" || viewing > 0) return;
    void markRoutineJobSeen(job.id);
    router.refresh();
    if (job.status === "lista" && job.planId)
      toast.success("Tu rutina está lista", {
        description: job.planName ?? "Ya está en Entrenamiento.",
        duration: 12_000,
        action: {
          label: "Ver rutina",
          onClick: () => router.push(`/entrenamiento/rutinas/${job.planId}`),
        },
      });
    else if (job.status === "fallo")
      toast.error("No se pudo crear tu rutina", {
        description: job.error ?? "Vuelve a intentarlo en un momento.",
        duration: 10_000,
      });
  }, [job, viewing, router]);

  return job?.status === "en_curso" && viewing === 0 ? (
    <GeneratingPill t0={t0} stage={job.stage} estimate={job.estimateMs} />
  ) : null;
}

/** «Armando tu rutina · 42 %», flotando abajo. Lleva a la pantalla. */
function GeneratingPill({
  t0,
  stage,
  estimate,
}: {
  t0: number;
  stage: Parameters<typeof progressFor>[0];
  estimate: number;
}) {
  const pathname = usePathname();
  const now = useNow(1000);
  const pct = Math.round(progressFor(stage, now - t0, estimate) * 100);
  if (pathname === GENERATING_HREF) return null;
  return (
    <Link
      href={GENERATING_HREF}
      className="rg-pill"
      aria-label={`Armando tu rutina, ${pct} %. Ver el avance`}
    >
      <span className="rg-pill-ring" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9.5" className="rg-pill-track" />
          <circle
            cx="12"
            cy="12"
            r="9.5"
            className="rg-pill-bar"
            pathLength={100}
            style={{ strokeDashoffset: 100 - pct }}
          />
        </svg>
      </span>
      <span className="rg-pill-text">Armando tu rutina</span>
      <span className="rg-pill-pct">{pct} %</span>
    </Link>
  );
}

/** La hora actual, refrescada cada `ms`. */
export function useNow(ms: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
