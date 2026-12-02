"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { markRoutineJobSeen } from "@/features/training/generate-actions";
import {
  GENERATION_STAGES,
  progressFor,
  remainingLabel,
} from "@/features/training/lib/generation-job";
import { holdRoutineView, pokeRoutineJob, useRoutineJob } from "./job-store";
import { useNow } from "./routine-job-watcher";

const ROUTINES = "/entrenamiento?vista=rutinas";

/**
 * La pantalla mientras se arma la rutina: anillo con el avance, el tiempo
 * que falta (estimado con lo que tardaron las anteriores), las etapas del
 * método y «Seguir usando la app». La generación corre en el servidor: salir
 * no la detiene, y al terminar la app avisa. Si la persona sigue aquí, el
 * final se celebra en la misma pantalla.
 */
export function RoutineGenerationProgress() {
  const router = useRouter();
  const { job, t0, loaded } = useRoutineJob();
  const now = useNow(200);
  const seen = useRef<string | null>(null);
  const canPush = usePushGranted();

  useEffect(() => holdRoutineView(), []);
  useEffect(() => pokeRoutineJob(), []);

  // Terminó con la pantalla abierta: se ve aquí, no hace falta otro aviso.
  useEffect(() => {
    if (!job || job.status === "en_curso" || seen.current === job.id) return;
    seen.current = job.id;
    void markRoutineJobSeen(job.id);
    router.refresh();
  }, [job, router]);

  if (!loaded)
    return (
      <div className="rg" aria-busy="true">
        <div className="rg-shell rg-ghost" />
      </div>
    );

  if (!job)
    return (
      <div className="rg">
        <Card>
          <p className="rg-eyebrow">Método AMS · IA</p>
          <h2 className="rg-title">No hay ninguna rutina armándose</h2>
          <p className="rg-text">
            Genera una desde Entrenamiento con tus respuestas y el método.
          </p>
          <div className="rg-actions">
            <Link href={ROUTINES} className="rg-btn" data-primary="">
              Ir a Entrenamiento
              <Arrow />
            </Link>
          </div>
        </Card>
      </div>
    );

  const done = job.status === "lista";
  const failed = job.status === "fallo";
  const elapsed = Math.max(0, now - t0);
  const pct = done
    ? 100
    : Math.round(progressFor(job.stage, elapsed, job.estimateMs) * 100);
  const currentIndex = GENERATION_STAGES.findIndex((s) => s.id === job.stage);

  return (
    <div className="rg" data-state={job.status}>
      <Card>
        <div className="rg-hero">
          <div className="rg-ring" aria-hidden="true">
            <span className="rg-halo" />
            <svg viewBox="0 0 168 168">
              <circle cx="84" cy="84" r="74" className="rg-track" />
              <circle
                cx="84"
                cy="84"
                r="74"
                className="rg-bar"
                pathLength={100}
                style={{ strokeDashoffset: 100 - pct }}
              />
            </svg>
            <div className="rg-ring-core">
              {done ? (
                <svg className="rg-check" viewBox="0 0 40 40">
                  <path d="M11 21.5 17.5 28 30 14" pathLength={1} />
                </svg>
              ) : failed ? (
                <span className="rg-fail-mark">!</span>
              ) : (
                <>
                  <span className="rg-pct">
                    {pct}
                    <small>%</small>
                  </span>
                  <span className="rg-left">
                    {remainingLabel(elapsed, job.estimateMs, pct / 100)}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="rg-head" aria-live="polite">
            <p className="rg-eyebrow">Método AMS · IA</p>
            <h2 className="rg-title" key={job.status}>
              {done
                ? "Tu rutina está lista"
                : failed
                  ? "No se pudo crear tu rutina"
                  : "Armando tu rutina"}
            </h2>
            <p className="rg-text" key={`${job.status}-t`}>
              {done
                ? (job.planName ?? "Ya está en Entrenamiento.") +
                  " · revísala antes de entrenar."
                : failed
                  ? (job.error ??
                    "Algo falló al generarla. Vuelve a intentarlo en un momento.")
                  : `Suele tardar ${remainingLabel(0, job.estimateMs).replace("≈ ", "")}. Puedes salir: seguimos aquí y te avisamos.`}
            </p>
          </div>
        </div>

        {!done && !failed ? (
          <ol className="rg-stages">
            {GENERATION_STAGES.filter(
              // «Corrigiendo» solo aparece si hizo falta un segundo intento.
              (s) => s.id !== "corrigiendo" || job.stage === "corrigiendo",
            ).map((s) => {
              const i = GENERATION_STAGES.findIndex((x) => x.id === s.id);
              const state =
                i < currentIndex ? "done" : i === currentIndex ? "now" : "next";
              return (
                <li key={s.id} className="rg-stage" data-state={state}>
                  <span className="rg-stage-dot" aria-hidden="true">
                    <svg viewBox="0 0 16 16">
                      <path d="M4 8.5 6.8 11 12 5.5" pathLength={1} />
                    </svg>
                  </span>
                  <span className="rg-stage-label">{s.label}</span>
                  {state === "now" ? (
                    <span className="sr-only">(en curso)</span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : null}

        <div className="rg-actions">
          {done && job.planId ? (
            <>
              <Link
                href={`/entrenamiento/rutinas/${job.planId}`}
                className="rg-btn"
                data-primary=""
              >
                Ver rutina
                <Arrow />
              </Link>
              <Link href={ROUTINES} className="rg-btn">
                Mis rutinas
              </Link>
            </>
          ) : failed ? (
            <Link href={ROUTINES} className="rg-btn" data-primary="">
              Volver a Entrenamiento
              <Arrow />
            </Link>
          ) : (
            <>
              <Link href={ROUTINES} className="rg-btn" data-primary="">
                Seguir usando la app
                <Arrow />
              </Link>
              <p className="rg-note">
                {canPush
                  ? "Si sales de la app, te llega una notificación al terminar."
                  : "Te avisamos en cualquier pantalla de la app al terminar."}
              </p>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

/** Doble bisel: bandeja y placa. */
function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rg-shell">
      <div className="rg-core">{children}</div>
    </div>
  );
}

function Arrow() {
  return (
    <span className="rg-btn-icon" aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="M3.5 8h9M8.5 4l4 4-4 4" />
      </svg>
    </span>
  );
}

/** ¿Hay avisos push activos en este dispositivo? */
function usePushGranted(): boolean {
  const [granted, setGranted] = useState(false);
  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "granted")
      return;
    navigator.serviceWorker?.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setGranted(Boolean(sub)))
      .catch(() => undefined);
  }, []);
  return granted;
}
