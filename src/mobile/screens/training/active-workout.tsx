"use client";

import {
  resumeFromPause,
  restRemainingMs,
  rirCell,
  rirTargetLabel,
  sessionElapsedMs,
  targetRir,
} from "@/features/training/lib/session-clock";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronLeft,
  Dumbbell,
  ListOrdered,
  MessageCircleQuestion,
  Pause,
  Plus,
  Search,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { canGoBackInApp } from "@/mobile/ui/back-button";
import { animateBack, markNav } from "@/mobile/nav-direction";
import { SwipeRow } from "@/mobile/ui/swipe-row";
import { useExitGuard } from "@/mobile/use-exit-guard";
import {
  WheelColumn,
  WheelGroup,
  Wheels,
  range,
  type WheelOption,
} from "@/mobile/ui/wheel";
import {
  clearLive,
  liveKeys,
  pruneLive,
  updateLive,
  useStored,
  type LivePause,
} from "./live-store";
import { notifyRestEnd } from "@/mobile/rest-notice";
import { playRestSound, unlockAudio } from "@/lib/rest-sound";
import { AlternatingPhotos } from "./exercise-detail";
import {
  addSessionPause,
  deleteSet,
  discardSession,
  finishSession,
  logSet,
  searchExercises,
  updateSet,
} from "@/features/training/actions";
import type {
  PlanExerciseView,
  SessionDetail,
  SessionSummary,
} from "@/features/training/queries";
import type { ExerciseHistory } from "@/features/training/lib/stats";
import {
  goalFor,
  summaryFor,
  type GoalContext,
} from "@/features/training/lib/session-goals";
import { suggestRaise } from "@/features/method/lib/progression";
import { useNow, mmss } from "@/features/training/components/live-session";
import { capital, musculo } from "@/features/training/components/training-ui";
import { triggerHaptic } from "@/lib/haptics";
import { Sheet } from "@/mobile/ui/sheet";
import { CheckCircle } from "@/mobile/ui/controls";
import { Ring } from "@/mobile/ui/display";
import { useSearch } from "@/mobile/ui/use-search";
import { ModelDisclosure } from "@/mobile/ui/exercise-model";
import { useUnits } from "@/mobile/units";
import { WorkoutSummary } from "./summary";
import { SwapSheet } from "./swap-sheet";
import { Haptic } from "@/mobile/ui/haptic";
import { ExerciseThumb } from "./guide-ui";
import { askHref } from "./ask";

type LoggedSet = {
  id: string;
  exerciseId: string;
  isWarmup: boolean;
  weightKg: number | null;
  repetitions: number | null;
  rir: number | null;
};

/**
 * Lo que se va a anotar. `rirSet`: la persona eligió el RIR; si no, la
 * casilla muestra el objetivo en gris y se anota ese.
 */
type Draft = { kg: number; reps: number; rir: number; rirSet?: boolean };

/** Las pistas de la primera sesión, una vez por teléfono. */
const HINTS = ["pausa", "anillo"] as const;
type Hint = (typeof HINTS)[number];
const hintKey = (h: Hint) => `pancis:pista:${h}`;

/** Por donde ibas: se guarda en el telefono (live-store.ts). */
type Progress = {
  index?: number;
  drafts: Record<string, Draft>;
  /** Filas de mas (o de menos) sobre las series del plan, por ejercicio. */
  rows: Record<string, number>;
  /** Ejercicios sumados en una sesion libre que aun no tienen series. */
  added: PlanExerciseView[];
  /** El ejercicio en pantalla, para la mini barra «Entrenando». */
  name?: string;
};

const NO_PROGRESS: Progress = { drafts: {}, rows: {}, added: [] };

/** Con barra se suman discos fraccionados; el resto va de medio en medio. */
function weightStep(equipment: string | null) {
  return equipment === "barra" ? 0.25 : 0.5;
}

const DECIMALES = (paso: number): WheelOption<number>[] =>
  range(0, 1 - paso, paso, (v) =>
    v === 0 ? ",0" : `,${String(v).split(".")[1]}`,
  );

/** Un descanso que termina dentro de `ms`. */
function restFor(ms: number) {
  return { endsAt: Date.now() + ms, total: ms };
}

/** Ejercicio de una sesion libre, armado desde el catalogo. */
function freeExercise(ex: {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string | null;
}): PlanExerciseView {
  return {
    id: `libre-${ex.id}`,
    exerciseId: ex.id,
    name: ex.name,
    primaryMuscle: ex.primaryMuscle,
    secondaryMuscles: ex.secondaryMuscles,
    equipment: ex.equipment,
    position: 0,
    sets: 3,
    repsMin: null,
    repsMax: null,
    rir: null,
    rirMin: null,
    rirMax: null,
    rpe: null,
    tempo: null,
    restSeconds: 90,
    restMin: null,
    restMax: null,
    notes: null,
    daySwap: null,
  };
}

/**
 * Entrenamiento activo, a pantalla completa.
 *
 * Arriba la foto con el reloj de la sesion: tocarlo pausa y reanuda (sin
 * hojas). En medio una fila por serie (#, peso, reps, RIR y check, del mismo
 * alto); en gris la meta de cada serie y el RIR objetivo, y un punto marca la
 * serie actual. Abajo, el anillo del avance por ejercicio (con su señal de
 * lista: tocarlo muestra todos), el siguiente y «Siguiente». Lo registrado se ve al instante; el
 * servidor lo confirma detras (las mismas acciones que escritorio).
 */
export function ActiveWorkout({
  session,
  history,
  coach = { progression: {} },
  images,
  imageEnds = {},
  backHref,
  today,
  timezone,
  recentSessions,
  doneThisWeek,
}: {
  session: SessionDetail;
  history: Record<string, ExerciseHistory>;
  /** Sesiones pasadas por ejercicio: la meta de cada serie (§7.1). */
  /** Historial y escalones de carga para la meta de cada serie (§7.1). */
  coach?: GoalContext;
  images: Record<string, string>;
  /** Foto final de los que no tienen animacion: se alterna con `images`. */
  imageEnds?: Record<string, string>;
  backHref: string;
  today: string;
  timezone: string;
  recentSessions: SessionSummary[];
  doneThisWeek: Record<string, string>;
}) {
  const now = useNow();
  const u = useUnits();
  const reduceMotion = useReducedMotion();
  const [pendingLog, startLog] = useTransition();
  const [finishing, startFinish] = useTransition();

  /* ── Series registradas (optimistas) ── */
  const [sets, applySet] = useOptimistic(
    session.sets as LoggedSet[],
    (
      state: LoggedSet[],
      action: { add: LoggedSet } | { remove: string } | { edit: LoggedSet },
    ) =>
      "add" in action
        ? [...state, action.add]
        : "edit" in action
          ? state.map((s) => (s.id === action.edit.id ? action.edit : s))
          : state.filter((s) => s.id !== action.remove),
  );

  /* ── Por donde ibas (en el telefono: sobrevive a cerrar la app) ── */
  const keys = liveKeys(session.id);
  const [progress] = useStored<Progress>(keys.progress, NO_PROGRESS);
  const update = (fn: (p: Progress) => Progress) =>
    updateLive(keys.progress, NO_PROGRESS, fn);
  useEffect(() => pruneLive(session.id), [session.id]);

  /* ── Ejercicios: los del plan; en sesion libre, los que se van sumando ── */
  const added = progress.added;
  const exercises = useMemo(() => {
    if (session.plannedExercises.length) return session.plannedExercises;
    const fromSets = new Map<string, PlanExerciseView>();
    for (const s of session.sets) {
      if (!fromSets.has(s.exerciseId))
        fromSets.set(
          s.exerciseId,
          freeExercise({
            id: s.exerciseId,
            name: s.exerciseName,
            primaryMuscle: "",
            secondaryMuscles: [],
            equipment: null,
          }),
        );
    }
    for (const a of added)
      if (!fromSets.has(a.exerciseId)) fromSets.set(a.exerciseId, a);
    return [...fromSets.values()];
  }, [session.plannedExercises, session.sets, added]);

  const effective = (exerciseId: string) =>
    sets.filter((s) => s.exerciseId === exerciseId && !s.isWarmup);

  // Sin nada guardado, el primer ejercicio con series pendientes.
  const [firstPending] = useState(() => {
    const i = session.plannedExercises.findIndex(
      (e) =>
        sets.filter((s) => s.exerciseId === e.exerciseId && !s.isWarmup)
          .length < (e.sets ?? 1),
    );
    return i >= 0 ? i : 0;
  });
  const index = Math.min(
    progress.index ?? firstPending,
    Math.max(0, exercises.length - 1),
  );
  const setIndex = (i: number) => update((p) => ({ ...p, index: i }));
  const e = exercises[index] ?? null;
  const next = exercises[index + 1] ?? null;
  const done = e ? effective(e.exerciseId) : [];
  // Las series del plan, mas las añadidas y menos las borradas; nunca menos
  // que las ya hechas.
  const rowsOf = (ex: PlanExerciseView, p: Progress) =>
    Math.max(
      (ex.sets ?? 3) + (p.rows[ex.exerciseId] ?? 0),
      effective(ex.exerciseId).length,
    );
  const rowsCount = e ? rowsOf(e, progress) : 0;
  const shiftRows = (ex: PlanExerciseView, delta: number) =>
    update((p) => ({
      ...p,
      rows: {
        ...p.rows,
        [ex.exerciseId]: Math.max(0, rowsOf(ex, p) + delta) - (ex.sets ?? 3),
      },
    }));

  // El nombre en pantalla, para la mini barra de la app.
  const name = e?.name;
  useEffect(() => {
    if (name) update((p) => (p.name === name ? p : { ...p, name }));
    // `update` escribe en el almacen; solo importa el nombre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  /* Lo de la ultima vez: si «la ultima vez» ya es hoy, la anterior. */
  const prev = e ? history[e.exerciseId] : undefined;
  const before =
    prev?.last && prev.last.date.slice(0, 10) < today
      ? prev.last
      : prev?.previous;
  /* La meta de hoy (SES-META-01): de ahí salen los valores sugeridos. */
  const goalOf = (ex: PlanExerciseView) => goalFor(ex, coach, today);
  const goal = e ? goalOf(e) : null;
  /* El RIR que pide la rutina: en la indicación y, en gris, en la casilla
     de RIR de cada serie por hacer. La casilla es el único control. */
  const rirTarget = rirTargetLabel(e ?? null);

  /* ── Valores de la serie actual ── */
  const drafts = progress.drafts;
  const setDraft = (ex: PlanExerciseView, d: Draft) =>
    update((p) => ({ ...p, drafts: { ...p.drafts, [ex.exerciseId]: d } }));
  const draftFor = (ex: PlanExerciseView): Draft => {
    const own = drafts[ex.exerciseId];
    if (own) return own;
    const doneSets = effective(ex.exerciseId);
    const last = doneSets.at(-1);
    const h = history[ex.exerciseId]?.last;
    const g = goalOf(ex);
    const target = g?.sets[doneSets.length] ?? g?.sets.at(-1);
    return {
      kg: last?.weightKg ?? target?.kg ?? h?.weightKg ?? 0,
      reps: target?.reps ?? last?.repetitions ?? ex.repsMax ?? ex.repsMin ?? 10,
      rir: targetRir(ex) ?? last?.rir ?? 2,
    };
  };
  const draft = e ? draftFor(e) : { kg: 0, reps: 10, rir: 2 };
  const [editing, setEditing] = useState(false);

  /* ── Descanso y pausa ── */
  const [rest, setRest] = useStored<{ endsAt: number; total: number } | null>(
    keys.rest,
    null,
  );
  /* Las pausas cerradas vienen del servidor (`pausedSeconds`); en la pestaña
     solo vive la pausa en curso y lo recien cerrado que el servidor aun no
     devolvio. Asi el reloj cuadra al recargar y en otro dispositivo. */
  const [pause, setPause] = useStored<LivePause>(keys.pause, {
    since: null,
    ms: 0,
  });
  // Lo enviado, atado al valor del servidor de ese momento: cuando el
  // servidor ya lo incluye (otra base), deja de sumarse.
  const [sent, setSent] = useState({ base: session.pausedSeconds, ms: 0 });
  const sentMs = sent.base === session.pausedSeconds ? sent.ms : 0;
  const paused = pause.since !== null;
  const elapsed = now
    ? sessionElapsedMs({
        now,
        startedAt: Date.parse(session.startedAt),
        pausedSeconds: session.pausedSeconds,
        sentMs,
        pauseSince: pause.since,
      })
    : 0;
  const restLeft = now ? restRemainingMs(rest, now, pause.since) : 0;

  /* iPhone sólo deja sonar audio tras un toque: el primero lo prepara. */
  useEffect(() => {
    const preparar = () => unlockAudio();
    window.addEventListener("pointerdown", preparar, { once: true });
    return () => window.removeEventListener("pointerdown", preparar);
  }, []);

  useEffect(() => {
    if (!rest || paused) return;
    const id = window.setTimeout(
      () => {
        setRest(null);
        triggerHaptic("success");
        if (document.visibilityState === "visible") playRestSound();
        toast("¡A la siguiente serie!");
        void notifyRestEnd();
      },
      Math.max(0, rest.endsAt - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [rest, paused, setRest]);

  const togglePause = () => {
    if (paused) {
      const r = resumeFromPause({
        now: Date.now(),
        pauseSince: pause.since!,
        rest,
      });
      setPause({ since: null, ms: 0 });
      setSent({ base: session.pausedSeconds, ms: sentMs + r.seconds * 1000 });
      // La pausa se descuenta de la duracion guardada de la sesion.
      if (r.seconds >= 1)
        void addSessionPause({
          sessionId: session.id,
          seconds: r.seconds,
        }).then((res) => {
          if (res && "error" in res) toast.error("No se guardó la pausa.");
        });
      // El descanso se congelo con la pausa: se corre lo mismo.
      if (r.rest && rest) setRest({ ...rest, endsAt: r.rest.endsAt });
    } else {
      setPause({ since: Date.now(), ms: 0 });
    }
  };

  /* ── Registrar y deshacer ── */
  const log = () => {
    if (!e) return;
    const isLast = e.sets ? done.length + 1 >= e.sets : false;
    startLog(async () => {
      applySet({
        add: {
          id: `tmp-${Date.now()}`,
          exerciseId: e.exerciseId,
          isWarmup: false,
          weightKg: draft.kg > 0 ? draft.kg : null,
          repetitions: draft.reps,
          rir: draft.rir,
        },
      });
      const result = await logSet({
        sessionId: session.id,
        exerciseId: e.exerciseId,
        isWarmup: false,
        weightKg: draft.kg > 0 ? draft.kg : undefined,
        repetitions: draft.reps,
        rir: draft.rir,
        restSeconds: e.restSeconds ?? undefined,
      });
      if (result && "error" in result)
        toast.error("No se guardó la serie. Intenta de nuevo.");
    });
    // SES-RIR-01: si sobró mucho, la siguiente serie con más peso.
    if (!isLast && suggestRaise(draft.rir, e.rirMax ?? e.rir))
      toast("Te sobró bastante: sube el peso en la siguiente serie.");
    // La siguiente serie parte de su meta; el borrador de esta ya se usó.
    if (drafts[e.exerciseId])
      update((p) => {
        const { [e.exerciseId]: _used, ...rest } = p.drafts;
        void _used;
        return { ...p, drafts: rest };
      });
    if (!isLast) {
      setRest(restFor((e.restSeconds ?? 90) * 1000));
    } else {
      setRest(null);
    }
  };

  const undo = (set: LoggedSet) => {
    if (set.id.startsWith("tmp-")) return;
    startLog(async () => {
      applySet({ remove: set.id });
      const result = await deleteSet({ setId: set.id });
      if (result && "error" in result)
        toast.error("No se pudo quitar la serie.");
    });
  };

  /* ── Corregir una serie ya marcada (volver a un ejercicio) ── */
  const [fixing, setFixing] = useState<{ set: LoggedSet; draft: Draft } | null>(
    null,
  );
  const openFix = (set: LoggedSet) =>
    setFixing({
      set,
      draft: {
        kg: set.weightKg ?? 0,
        reps: set.repetitions ?? 1,
        rir: set.rir ?? 0,
      },
    });
  const saveFix = () => {
    if (!fixing) return;
    const { set, draft: d } = fixing;
    setFixing(null);
    const same =
      (set.weightKg ?? 0) === d.kg &&
      (set.repetitions ?? 0) === d.reps &&
      (set.rir ?? null) === d.rir;
    if (same || set.id.startsWith("tmp-")) return;
    startLog(async () => {
      applySet({
        edit: {
          ...set,
          weightKg: d.kg > 0 ? d.kg : null,
          repetitions: d.reps,
          rir: d.rir,
        },
      });
      const result = await updateSet({
        setId: set.id,
        weightKg: d.kg > 0 ? d.kg : null,
        repetitions: d.reps,
        rir: d.rir,
      });
      if (result && "error" in result)
        toast.error("No se guardó la corrección. Intenta de nuevo.");
      else toast.success("Serie corregida.");
    });
  };

  /* ── Borrar y sumar filas ── */
  /** Una serie hecha: se borra con su fila; «Deshacer» la vuelve a anotar. */
  const removeDone = (ex: PlanExerciseView, set: LoggedSet) => {
    undo(set);
    shiftRows(ex, -1);
    toast("Serie borrada", {
      action: {
        label: "Deshacer",
        onClick: () => {
          shiftRows(ex, 1);
          startLog(async () => {
            applySet({ add: { ...set, id: `tmp-${Date.now()}` } });
            const result = await logSet({
              sessionId: session.id,
              exerciseId: set.exerciseId,
              isWarmup: set.isWarmup,
              weightKg: set.weightKg ?? undefined,
              repetitions: set.repetitions ?? undefined,
              rir: set.rir ?? undefined,
              restSeconds: ex.restSeconds ?? undefined,
            });
            if (result && "error" in result)
              toast.error("No se pudo recuperar la serie.");
          });
        },
      },
    });
  };
  /** Una fila pendiente: solo deja de estar. */
  const removePending = (ex: PlanExerciseView) => {
    shiftRows(ex, -1);
    toast("Serie quitada", {
      action: { label: "Deshacer", onClick: () => shiftRows(ex, 1) },
    });
  };
  /** «+ Serie»: otra fila con el peso y las reps de la ultima hecha. */
  const addRow = (ex: PlanExerciseView) => {
    const last = effective(ex.exerciseId).at(-1);
    const pendientes = rowsOf(ex, progress) > effective(ex.exerciseId).length;
    if (last && !pendientes)
      setDraft(ex, {
        kg: last.weightKg ?? draft.kg,
        reps: last.repetitions ?? draft.reps,
        rir: last.rir ?? draft.rir,
      });
    shiftRows(ex, 1);
    triggerHaptic("selection");
  };

  /* ── Hojas ── */
  const [swapOpen, setSwapOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [summary, setSummary] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);

  /* ── Pistas de la primera sesión: una a la vez, se cierran solas. La
     del anillo espera a que el anillo esté a la vista. ── */
  const [hint, setHint] = useState<Hint | null>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const seen = (h: Hint) => {
      try {
        return localStorage.getItem(hintKey(h)) !== null;
      } catch {
        return true; // sin almacenamiento, mejor no insistir
      }
    };
    const pending = HINTS.filter((h) => !seen(h));
    if (pending.length === 0) return;
    let timer = 0;
    let io: IntersectionObserver | null = null;
    const showFor = (h: Hint, then?: () => void) => {
      try {
        localStorage.setItem(hintKey(h), "1");
      } catch {}
      setHint(h);
      timer = window.setTimeout(() => {
        setHint((x) => (x === h ? null : x));
        then?.();
      }, 3800);
    };
    const ring = () => {
      const el = ringRef.current;
      if (!pending.includes("anillo") || !el) return;
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          io?.disconnect();
          timer = window.setTimeout(() => showFor("anillo"), 450);
        },
        { threshold: 1 },
      );
      io.observe(el);
    };
    if (pending.includes("pausa"))
      timer = window.setTimeout(() => showFor("pausa", ring), 900);
    else ring();
    return () => {
      window.clearTimeout(timer);
      io?.disconnect();
    };
  }, []);

  /* ── Salir: «Volver» y el atras del sistema preguntan ── */
  const router = useRouter();
  const guard = useExitGuard((rearm) => {
    // Desde el resumen, atras vuelve a la sesion.
    if (summary) {
      setSummary(false);
      rearm();
    } else setExitOpen(true);
  });
  const keepGoing = () => {
    setExitOpen(false);
    guard.arm();
  };
  /** «Dejar en curso»: a la pantalla de antes; la mini barra trae de vuelta. */
  const leave = () => {
    setExitOpen(false);
    if (!canGoBackInApp()) {
      guard.disarm();
      markNav("back");
      router.replace(backHref);
    } else if (guard.disarm()) {
      // Habia una entrada de guardia encima: se saltan las dos.
      animateBack(() => window.history.go(-2));
    } else {
      animateBack(() => router.back());
    }
  };

  const finish = () =>
    startFinish(async () => {
      // Terminar en pausa: esa pausa tampoco cuenta en la duración.
      if (pause.since !== null) {
        const { seconds } = resumeFromPause({
          now: Date.now(),
          pauseSince: pause.since,
          rest: null,
        });
        if (seconds >= 1)
          await addSessionPause({ sessionId: session.id, seconds });
      }
      clearLive(session.id);
      const result = await finishSession({
        sessionId: session.id,
        returnTo: "/",
      });
      if (result && "error" in result)
        toast.error("No se pudo guardar el entrenamiento.");
    });

  if (summary) {
    return (
      <WorkoutSummary
        session={session}
        exercises={exercises}
        sets={sets}
        history={history}
        notes={summaryFor(exercises, sets, coach, today)}
        elapsedMs={elapsed}
        today={today}
        timezone={timezone}
        recentSessions={recentSessions}
        doneThisWeek={doneThisWeek}
        saving={finishing}
        onSave={finish}
        onBack={() => setSummary(false)}
      />
    );
  }

  /** Ejercicios con series por hacer (los que se saltaron siguen ahí). */
  const pendingOf = (ex: PlanExerciseView) =>
    Math.max(0, rowsOf(ex, progress) - effective(ex.exerciseId).length);
  const left = exercises.filter((ex) => pendingOf(ex) > 0);
  const goTo = (i: number) => {
    triggerHaptic("selection");
    setIndex(i);
    setEditing(false);
  };

  const image = e ? images[e.exerciseId] : undefined;
  const imageEnd = e ? imageEnds[e.exerciseId] : undefined;
  const muscles = e
    ? [e.primaryMuscle, ...e.secondaryMuscles.slice(0, 2)]
        .filter(Boolean)
        .map((m) => capital(musculo(m)))
    : [];

  return (
    <div className="m-active" data-m-fullscreen="">
      <div className="m-active-hero">
        {image && imageEnd ? (
          <AlternatingPhotos key={image} start={image} end={imageEnd} />
        ) : image ? (
          // eslint-disable-next-line @next/next/no-img-element -- foto del catalogo
          <img
            src={image}
            alt=""
            className="m-active-photo"
            // Las animaciones de exercises-dataset son dibujos pequeños sobre
            // blanco: enteras, sin recortar.
            style={
              image.includes("exercises-dataset")
                ? { objectFit: "contain" }
                : undefined
            }
          />
        ) : (
          <div className="m-active-placeholder" aria-hidden="true">
            <Dumbbell size={40} strokeWidth={1.5} />
          </div>
        )}
        <div className="m-active-fade" aria-hidden="true" />
        <div className="m-active-top">
          <button
            type="button"
            aria-label="Salir del entrenamiento"
            className="m-icon-btn m-press"
            data-glass=""
            onClick={() => setExitOpen(true)}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <div className="m-active-clock-wrap">
            {/* Tocar el tiempo pausa y reanuda; sin hojas. En pausa se
                atenúa y su ícono pasa a pausa. */}
            <button
              type="button"
              className="m-active-clock m-press"
              data-paused={paused ? "" : undefined}
              aria-pressed={paused}
              aria-label={paused ? "Sesión en pausa. Seguir" : "Pausar sesión"}
              onClick={() => {
                triggerHaptic("selection");
                togglePause();
                if (hint === "pausa") setHint(null);
              }}
            >
              {paused ? (
                <Pause
                  size={16}
                  fill="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <Timer size={16} strokeWidth={2} aria-hidden="true" />
              )}
              <span className="m-num" role="timer">
                {now ? mmss(elapsed) : "—"}
              </span>
              {session.dayName && (
                <span className="m-active-day">{session.dayName}</span>
              )}
            </button>
            <HintBubble show={hint === "pausa"} side="below">
              Toca el tiempo para pausar
            </HintBubble>
          </div>
          {/* Equilibra el «volver» para que el tiempo quede al centro. */}
          <span className="m-active-top-spacer" aria-hidden="true" />
        </div>
        <div className="m-active-title">
          <div className="m-sub">
            {exercises.length
              ? `Ejercicio ${index + 1} de ${exercises.length}`
              : "Sesión libre"}
          </div>
          <h1 className="m-active-name">
            {e?.name ?? "Agrega tu primer ejercicio"}
          </h1>
          {e?.daySwap && (
            <div className="m-sub">En lugar de {e.daySwap.name} · solo hoy</div>
          )}
          {muscles.length > 0 && (
            <div className="m-row" style={{ gap: 6, flexWrap: "wrap" }}>
              {muscles.map((m) => (
                <span key={m} className="m-chip">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {e ? (
        <div className="m-active-body">
          {goal && <p className="m-goal">{goal.text}</p>}
          {rirTarget !== null && (
            <p className="m-goal-rir">RIR objetivo: {rirTarget}</p>
          )}
          <div className="m-set-grid m-eyebrow" aria-hidden="true">
            <span>#</span>
            <span>Peso</span>
            <span>Reps</span>
            <span>RIR</span>
            <span />
          </div>
          <ol className="m-sets" aria-label="Series">
            {Array.from({ length: rowsCount }, (_, i) => {
              const set = done[i];
              const current = i === done.length;
              const vals = set
                ? {
                    kg: set.weightKg ?? 0,
                    reps: set.repetitions ?? 0,
                    rir: set.rir,
                  }
                : current
                  ? draft
                  : {
                      kg: goal?.sets[i]?.kg ?? before?.weightKg ?? draft.kg,
                      reps:
                        goal?.sets[i]?.reps ??
                        before?.repetitions ??
                        draft.reps,
                      rir: draft.rir,
                    };
              // Sin elegir, la casilla de RIR muestra el objetivo en gris.
              const { text: rirText, hint: rirHint } = rirCell({
                done: set ? { rir: set.rir } : undefined,
                current,
                rirSet: Boolean(draft.rirSet),
                target: rirTarget,
                draftRir: draft.rir,
              });
              const tone = set ? "done" : current ? "current" : "future";
              const editable = current && !paused;
              // Una serie hecha se corrige tocándola (peso, reps o RIR).
              const fixable = Boolean(set) && !paused;
              const onValue = () => (set ? openFix(set) : setEditing(true));
              return (
                <SwipeRow
                  key={set ? set.id : `p-${i}`}
                  className="m-set-grid m-set-row"
                  data-tone={tone}
                  deleteLabel={`Borrar serie ${i + 1}`}
                  disabled={set ? set.id.startsWith("tmp-") : false}
                  onDelete={() => (set ? removeDone(e, set) : removePending(e))}
                >
                  <span className="m-set-n">
                    {current ? (
                      <span
                        className="m-set-dot"
                        role="img"
                        aria-label="Serie actual"
                      />
                    ) : (
                      <span className="m-num">{i + 1}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    className="m-set-pill"
                    disabled={!editable && !fixable}
                    aria-label={`Serie ${i + 1}, peso ${vals.kg ? u.fmtWeight(vals.kg) : 0} ${u.weightUnit}${editable ? ". Editar" : fixable ? ". Corregir" : ""}`}
                    onClick={onValue}
                  >
                    <span className="m-num">
                      {vals.kg ? u.fmtWeight(vals.kg) : "—"}
                    </span>
                    <small>{u.weightUnit}</small>
                  </button>
                  <button
                    type="button"
                    className="m-set-pill"
                    disabled={!editable && !fixable}
                    aria-label={`Serie ${i + 1}, ${vals.reps} repeticiones${editable ? ". Editar" : fixable ? ". Corregir" : ""}`}
                    onClick={onValue}
                  >
                    <span className="m-num">{vals.reps || "—"}</span>
                    <small>reps</small>
                  </button>
                  <button
                    type="button"
                    className="m-set-pill"
                    data-hint={rirHint ? "" : undefined}
                    disabled={!editable && !fixable}
                    aria-label={`Serie ${i + 1}, RIR ${rirText}${rirHint ? " (objetivo)" : ""}${editable ? ". Editar" : fixable ? ". Corregir" : ""}`}
                    onClick={onValue}
                  >
                    <span className="m-num">{rirText}</span>
                  </button>
                  <CheckCircle
                    size="sm"
                    checked={Boolean(set)}
                    current={current}
                    disabled={(!set && !current) || pendingLog || paused}
                    label={
                      set
                        ? `Desmarcar serie ${i + 1}`
                        : `Completar serie ${i + 1}`
                    }
                    onToggle={() => (set ? undo(set) : log())}
                  />
                </SwipeRow>
              );
            })}
          </ol>
          <button
            type="button"
            className="m-set-add m-press"
            onClick={() => addRow(e)}
          >
            <Haptic />
            <Plus size={16} aria-hidden="true" />
            Serie
          </button>
          <p className="m-sets-help">
            {goal || rirTarget !== null
              ? "En gris, la meta de cada serie. "
              : before
                ? "En gris, tu sesión anterior. "
                : ""}
            Toca un valor para cambiarlo; desliza a la izquierda para borrar.
          </p>
          <div className="m-row m-ex-actions">
            {session.plannedExercises.length > 0 && (
              <button
                type="button"
                className="m-btn m-press"
                onClick={() => setSwapOpen(true)}
              >
                <ArrowLeftRight size={16} aria-hidden="true" />
                Cambiar solo hoy
              </button>
            )}
            {session.plannedExercises.length === 0 && (
              <button
                type="button"
                className="m-btn m-press"
                onClick={() => setAddOpen(true)}
              >
                <Dumbbell size={16} aria-hidden="true" />
                Ejercicio
              </button>
            )}
            {session.planId && (
              <Link
                href={askHref({
                  planId: session.planId,
                  exerciseId: e.daySwap?.exerciseId ?? e.exerciseId,
                  back: "/entrenamiento?vista=sesion",
                })}
                className="m-btn m-press"
                aria-label={`Preguntar a la IA sobre ${e.name}`}
              >
                <MessageCircleQuestion size={16} aria-hidden="true" />
                Preguntar a la IA
              </Link>
            )}
          </div>
          <ModelDisclosure key={e.exerciseId} exercises={[e]} />
        </div>
      ) : (
        <div className="m-active-body">
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            data-block=""
            onClick={() => setAddOpen(true)}
          >
            <Plus size={18} aria-hidden="true" />
            Agregar ejercicio
          </button>
        </div>
      )}

      <div className="m-active-spacer" />

      <AnimatePresence>
        {rest && restLeft > 0 && (
          <motion.div
            key="rest"
            className="m-rest"
            role="timer"
            aria-live="polite"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
            transition={{ duration: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div style={{ flex: 1 }}>
              <div className="m-sub" style={{ fontSize: 12 }}>
                {paused ? "Descanso en pausa" : "Descanso"}
              </div>
              <div className="m-num m-rest-time">{mmss(restLeft)}</div>
            </div>
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              aria-label="Restar 15 segundos"
              onClick={() => setRest({ ...rest, endsAt: rest.endsAt - 15000 })}
            >
              −15
            </button>
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              aria-label="Sumar 15 segundos"
              onClick={() =>
                setRest({
                  endsAt: rest.endsAt + 15000,
                  total: rest.total + 15000,
                })
              }
            >
              +15
            </button>
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              onClick={() => setRest(null)}
            >
              Saltar
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="m-active-foot">
        {index > 0 && (
          <button
            type="button"
            className="m-icon-btn m-press"
            aria-label={`Volver a ${exercises[index - 1]?.name ?? "el anterior"}`}
            onClick={() => goTo(index - 1)}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        )}
        <span className="m-foot-ring-wrap" ref={ringRef}>
          <button
            type="button"
            className="m-foot-ring m-press"
            aria-label={`Ejercicio ${index + 1} de ${exercises.length}. Ver todos`}
            disabled={exercises.length === 0}
            onClick={() => {
              if (hint === "anillo") setHint(null);
              setListOpen(true);
            }}
          >
            <Ring
              value={exercises.length ? (index + 1) / exercises.length : 0}
              size={48}
            >
              <span className="m-num" style={{ fontSize: 13 }}>
                {exercises.length ? `${index + 1}/${exercises.length}` : "—"}
              </span>
            </Ring>
            {/* La señal de que abre la lista de todos los ejercicios. */}
            <span className="m-foot-ring-badge" aria-hidden="true">
              <ListOrdered size={11} strokeWidth={2.6} />
            </span>
          </button>
          <HintBubble show={hint === "anillo"} side="above">
            Toca para ver todos los ejercicios
          </HintBubble>
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="m-sub" style={{ fontSize: 12 }}>
            {next ? "Siguiente" : "Último ejercicio"}
          </div>
          <div className="m-list-row-title">
            {next?.name ?? "Terminar y revisar"}
          </div>
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          style={{ height: 48, padding: "0 18px", fontSize: 15 }}
          onClick={() => {
            triggerHaptic("selection");
            if (next) {
              setIndex(index + 1);
              setEditing(false);
            } else if (left.some((ex) => ex.exerciseId !== e?.exerciseId))
              setLeftOpen(true);
            else setSummary(true);
          }}
        >
          <Haptic />
          {next ? "Siguiente" : "Terminar"}
          <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>

      {e && (
        <SetWheelsSheet
          open={editing}
          onClose={() => setEditing(false)}
          title={`Serie ${done.length + 1}`}
          draft={draft}
          equipment={e.equipment}
          onChange={(d) => setDraft(e, d)}
        />
      )}

      <Sheet
        open={exitOpen}
        onOpenChange={(o) => !o && keepGoing()}
        title="¿Salir del entrenamiento?"
        description="Puedes terminarlo ahora o dejarlo abierto y volver desde la barra «Entrenando»."
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          onClick={() => {
            setExitOpen(false);
            guard.arm();
            setSummary(true);
          }}
        >
          Terminar entrenamiento
        </button>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={leave}
        >
          Dejar en curso
        </button>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="danger"
          data-block=""
          disabled={finishing}
          onClick={() => {
            setExitOpen(false);
            guard.arm();
            if (!paused) togglePause();
            setDiscardOpen(true);
          }}
        >
          <Trash2 size={16} aria-hidden="true" />
          Descartar sesión
        </button>
      </Sheet>

      {e && session.plannedExercises.length > 0 && (
        <SwapSheet
          key={e.id}
          exercise={e}
          open={swapOpen}
          onOpenChange={setSwapOpen}
        />
      )}

      {/* Descartar es irreversible: hoja propia, roja, que dice que se pierde. */}
      <Sheet
        open={discardOpen}
        onOpenChange={(o) => {
          setDiscardOpen(o);
          if (!o && paused) togglePause();
        }}
        title="¿Descartar este entrenamiento?"
        description={(() => {
          const n = sets.filter((st) => !st.isWarmup).length;
          return n
            ? `Se perderán ${n === 1 ? "la serie registrada" : `las ${n} series registradas`} y el tiempo de la sesión. No se puede deshacer.`
            : "Se perderá el tiempo de la sesión. No se puede deshacer.";
        })()}
        icon={
          <span className="m-sheet-icon" data-tone="danger" aria-hidden="true">
            <AlertTriangle size={24} />
          </span>
        }
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="destructive"
          data-block=""
          disabled={finishing}
          onClick={() =>
            startFinish(async () => {
              clearLive(session.id);
              await discardSession({ sessionId: session.id });
            })
          }
        >
          {finishing ? "Descartando…" : "Descartar"}
        </button>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => {
            setDiscardOpen(false);
            if (paused) togglePause();
          }}
        >
          Seguir entrenando
        </button>
      </Sheet>

      <Sheet
        open={listOpen}
        onOpenChange={setListOpen}
        title="Ejercicios de hoy"
        description="Toca uno para ir. Lo registrado y lo que ibas escribiendo se guardan al moverte."
      >
        <ol className="m-session-list">
          {exercises.map((ex, i) => {
            const hechas = effective(ex.exerciseId).length;
            const total = rowsOf(ex, progress);
            const done = total > 0 && hechas >= total;
            return (
              <li key={ex.id}>
                <button
                  type="button"
                  className="m-session-item m-press"
                  aria-current={i === index ? "step" : undefined}
                  data-done={done ? "" : undefined}
                  onClick={() => {
                    goTo(i);
                    setListOpen(false);
                  }}
                >
                  <ExerciseThumb src={images[ex.exerciseId]} size={52} />
                  <span className="m-list-row-main">
                    <span className="m-list-row-title">{ex.name}</span>
                    <span className="m-list-row-sub">
                      {i === index
                        ? "En pantalla"
                        : hechas === 0
                          ? "Sin empezar"
                          : done
                            ? "Hecho"
                            : "A medias"}
                    </span>
                  </span>
                  <span className="m-session-item-state m-num">
                    {done && (
                      <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                    )}
                    {hechas}/{total}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Sheet>

      <Sheet
        open={leftOpen}
        onOpenChange={setLeftOpen}
        title="Te quedan ejercicios sin terminar"
        description="Puedes volver a ellos ahora o terminar igual; lo que no hiciste no se registra."
      >
        <div className="m-stack">
          {left.map((ex) => (
            <button
              key={ex.id}
              type="button"
              className="m-session-item m-press"
              onClick={() => {
                goTo(exercises.indexOf(ex));
                setLeftOpen(false);
              }}
            >
              <ExerciseThumb src={images[ex.exerciseId]} size={44} />
              <span className="m-list-row-main">
                <span className="m-list-row-title">{ex.name}</span>
                <span className="m-list-row-sub">
                  {pendingOf(ex) === 1
                    ? "Falta 1 serie"
                    : `Faltan ${pendingOf(ex)} series`}
                </span>
              </span>
              <span className="m-session-item-state">Ir</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => {
            setLeftOpen(false);
            setSummary(true);
          }}
        >
          Terminar igual
        </button>
      </Sheet>

      {fixing && (
        <SetWheelsSheet
          open
          onClose={saveFix}
          title="Corregir serie"
          draft={fixing.draft}
          equipment={
            exercises.find((x) => x.exerciseId === fixing.set.exerciseId)
              ?.equipment ?? null
          }
          onChange={(d) => setFixing((f) => (f ? { ...f, draft: d } : f))}
        />
      )}

      <AddExerciseSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        onPick={(ex) => {
          update((p) => ({ ...p, added: [...p.added, freeExercise(ex)] }));
          setIndex(exercises.length);
          setAddOpen(false);
        }}
      />
    </div>
  );
}

function AddExerciseSheet({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (ex: {
    id: string;
    name: string;
    primaryMuscle: string;
    secondaryMuscles: string[];
    equipment: string | null;
  }) => void;
}) {
  const [term, setTerm] = useState("");
  const results = useSearch(term, async (q) => {
    const r = await searchExercises({ term: q });
    return "error" in r ? null : r.results.slice(0, 12);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Agregar ejercicio">
      <label className="m-search">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Buscar ejercicio</span>
        <input
          type="search"
          placeholder="Buscar ejercicio"
          value={term}
          onChange={(ev) => setTerm(ev.target.value)}
        />
      </label>
      <div className="m-stack">
        {results.map((r) => (
          <button
            key={r.id}
            type="button"
            className="m-option m-press"
            data-thumb=""
            onClick={() => onPick(r)}
          >
            <ExerciseThumb src={r.image} />
            <span className="m-list-row-main">
              <span className="m-list-row-title">{r.name}</span>
              <span className="m-list-row-sub">
                {capital(musculo(r.primaryMuscle))}
              </span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/**
 * Los valores de la serie en ruedas tipo iOS: peso en enteros y decimales
 * (en la unidad del usuario; se guarda en kg), reps y RIR. Arranca en el
 * valor anterior y cada giro se aplica al momento.
 */
function SetWheelsSheet({
  open,
  onClose,
  title,
  draft,
  equipment,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  draft: Draft;
  equipment: string | null;
  onChange: (d: Draft) => void;
}) {
  const u = useUnits();
  const paso = weightStep(equipment);
  const w = Math.round(u.weight(draft.kg) / paso) * paso;
  const entero = Math.floor(w + 1e-9);
  const decimal = Math.round((w - entero) * 100) / 100;
  const enteros = useMemo(
    () => range(0, u.imperial ? 1100 : 500),
    [u.imperial],
  );
  const decimales = useMemo(() => DECIMALES(paso), [paso]);
  const reps = useMemo(() => range(1, Math.max(30, draft.reps)), [draft.reps]);
  const rirs = useMemo(() => range(0, Math.max(5, draft.rir)), [draft.rir]);
  const peso = (ent: number, dec: number) =>
    onChange({ ...draft, kg: Math.round(u.toKg(ent + dec) * 100) / 100 });

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()} title={title}>
      <Wheels>
        <WheelGroup label="Peso" unit={u.weightUnit}>
          <WheelColumn
            label={`Peso, ${u.weightUnit} enteros`}
            options={enteros}
            value={entero}
            onChange={(v) => peso(v, decimal)}
          />
          <WheelColumn
            label="Peso, decimales"
            options={decimales}
            value={decimal}
            onChange={(v) => peso(entero, v)}
          />
        </WheelGroup>
        <WheelGroup label="Reps">
          <WheelColumn
            label="Repeticiones"
            options={reps}
            value={draft.reps}
            onChange={(v) => onChange({ ...draft, reps: v })}
          />
        </WheelGroup>
        <WheelGroup label="RIR">
          <WheelColumn
            label="Repeticiones en reserva"
            options={rirs}
            value={draft.rir}
            onChange={(v) => onChange({ ...draft, rir: v, rirSet: true })}
          />
        </WheelGroup>
      </Wheels>
      <button
        type="button"
        className="m-btn m-press"
        data-variant="primary"
        data-block=""
        onClick={onClose}
      >
        Listo
      </button>
    </Sheet>
  );
}

/**
 * Pista breve de la primera sesión: aparece junto a lo que explica y se va
 * sola. Entra desde su ancla (sube o baja 4 px con un leve zoom); con
 * «reducir movimiento», solo un fundido.
 */
function HintBubble({
  show,
  side,
  children,
}: {
  show: boolean;
  side: "above" | "below";
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const dy = side === "below" ? -4 : 4;
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          className="m-hint"
          data-side={side}
          role="status"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: dy, scale: 0.96 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: dy, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
