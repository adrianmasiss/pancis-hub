"use client";

import { useState, useTransition } from "react";
import type { RoutineDefaults } from "@/features/method/lib/routine";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronLeft, Info, Pencil, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { startRoutineGeneration } from "@/features/training/generate-actions";
import { setRoutineJob } from "@/features/training/generation/job-store";
import { GENERATING_HREF } from "@/features/training/generation/routine-job-watcher";
import {
  EQUIPOS,
  NIVELES,
  type Questionnaire,
} from "@/features/training/lib/routine-generation";
import { LAGGING, SPORTS } from "@/features/method/lib/profile";
import {
  NOTES_MAX_LENGTH,
  cleanNotes,
  type NotesAnalysis,
} from "@/features/method/lib/notes";
import { saveMethodNotes } from "@/features/method/notes-actions";
import {
  NOTES_PLACEHOLDER,
  NotesInsights,
} from "@/features/method/components/method-notes";
import { goBack } from "@/mobile/ui/back-button";

const SPORT_SUB: Record<Questionnaire["sport"], string> = {
  ninguno: "Solo gimnasio",
  cardio: "Bici, caminadora, natación…",
  deporte: "Fútbol, artes marciales, pádel…",
  correr: "Preparas una carrera: 10K, medio maratón…",
};

const LAGGING_SUB: Record<Questionnaire["lagging"], string> = {
  ninguno: "Rutina equilibrada",
  brazos: "Bíceps y tríceps 4 veces por semana",
  torso_v: "Deltoide medio y dorsal 3–4 veces",
  pierna_gluteo: "Cuádriceps, isquios y glúteo 3 veces",
};

const NIVEL_SUB: Record<Questionnaire["level"], string> = {
  principiante: "Menos de 1 año entrenando con constancia",
  intermedio: "Entre 1 y 3 años, conoces los básicos",
  avanzado: "Más de 3 años y técnica sólida",
};

/** El Método AMS no pasa de 4 días de pesas; 2 es la semana complicada. */
const DIAS = ["2", "3", "4"] as const;
const MINUTOS = ["45", "60"] as const;

const MOLESTIAS = [
  "Hombro",
  "Rodilla",
  "Espalda baja",
  "Muñeca",
  "Codo",
  "Cadera",
];

const PASOS = [
  {
    id: "dias",
    title: "¿Cuántos días de pesas por semana?",
    help: "El método usa 3–4 días. Si te sobra tiempo, súmalo como cardio o deporte.",
  },
  {
    id: "minutos",
    title: "¿Cuánto dura cada sesión?",
    help: "Con 45 min se arma la versión express.",
  },
  {
    id: "deporte",
    title: "¿Haces algo además de pesas?",
    help: "La rutina deja espacio para que progreses en ambos.",
  },
  {
    id: "nivel",
    title: "¿Cuánta experiencia tienes?",
    help: "Define el volumen y qué tan técnicos son los ejercicios.",
  },
  {
    id: "equipo",
    title: "¿Con qué equipo cuentas?",
    help: "Elige todo lo que tengas a mano.",
  },
  {
    id: "molestias",
    title: "¿Alguna lesión o molestia?",
    help: "La IA evita los ejercicios que la carguen.",
  },
  {
    id: "rezagado",
    title: "¿Algún grupo va rezagado?",
    help: "Se le da más días por semana, no más ejercicios el mismo día.",
  },
  {
    id: "notas",
    title: "¿Algo más que la IA deba saber?",
    help: "Gustos, horarios, lo que te acomoda. La IA lo adapta al método, nunca al revés, y lo recuerda para el copiloto.",
  },
  {
    id: "resumen",
    title: "Revisa tus respuestas",
    help: "Toca una para cambiarla.",
  },
] as const;

type Paso = (typeof PASOS)[number]["id"];

/**
 * Cuestionario para que la IA arme una rutina con el Método AMS: las respuestas
 * eligen la plantilla (R1–R17) y la IA la adapta. Una pregunta por pantalla, con
 * barra de avance, «Atrás» arriba y «Siguiente» fijo abajo (apagado hasta
 * responder). El ultimo paso resume y avisa que la arma una IA.
 */
export function AiQuestionnaire({
  aiEnabled,
  savedNotes,
  defaults,
}: {
  aiEnabled: boolean;
  /** Lo que el perfil del método ya sabe (equipo, lesiones, minutos…). */
  defaults?: RoutineDefaults;
  /** Las «Notas para la IA» ya guardadas: el paso de notas parte de ellas. */
  savedNotes: { notes: string; analysis: NotesAnalysis | null };
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  /* +1 al avanzar, -1 al volver: decide hacia donde se desliza. */
  const [dir, setDir] = useState(1);
  /* Si se llego a un paso desde el resumen, «Siguiente» vuelve al resumen. */
  const [desdeResumen, setDesdeResumen] = useState(false);
  const [days, setDays] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<string | null>(
    defaults?.sessionMinutes
      ? defaults.sessionMinutes <= 45
        ? "45"
        : "60"
      : null,
  );
  const [sport, setSport] = useState<Questionnaire["sport"] | null>(
    defaults?.sport ?? null,
  );
  const [level, setLevel] = useState<Questionnaire["level"] | null>(null);
  const [equipment, setEquipment] = useState<Questionnaire["equipment"]>(
    defaults?.equipment ?? [],
  );
  /* null = sin responder; [] = «Ninguna». */
  const [molestias, setMolestias] = useState<string[] | null>(() => {
    const zones = (defaults?.injuries ?? []).map((z) => z.toLowerCase());
    const known = MOLESTIAS.filter((m) => zones.includes(m.toLowerCase()));
    return known.length ? [...known] : null;
  });
  const [notes, setNotes] = useState(savedNotes.notes);
  const [nombre, setNombre] = useState("");
  const [analysis, setAnalysis] = useState(savedNotes.analysis);
  const [analyzing, startAnalyzing] = useTransition();
  const analysisFresh =
    analysis !== null && analysis.forNotes === cleanNotes(notes);
  const [lagging, setLagging] = useState<Questionnaire["lagging"] | null>(
    defaults?.lagging ?? null,
  );
  const [pending, startTransition] = useTransition();

  const paso = PASOS[i]!;
  const resumen = PASOS.length - 1;
  const respondido: Record<Paso, boolean> = {
    dias: days !== null,
    minutos: minutes !== null,
    deporte: sport !== null,
    nivel: level !== null,
    equipo: equipment.length > 0,
    molestias: molestias !== null,
    rezagado: lagging !== null,
    notas: true,
    resumen: true,
  };

  const ir = (n: number) => {
    setDir(n > i ? 1 : -1);
    setI(n);
  };
  const siguiente = () => {
    if (desdeResumen) {
      setDesdeResumen(false);
      ir(resumen);
    } else ir(i + 1);
  };
  const atras = () => {
    if (i === 0) goBack(router, "/entrenamiento?vista=rutinas");
    else ir(i - 1);
  };

  const submit = () =>
    startTransition(async () => {
      if (!days || !minutes || !sport || !lagging || !level) return;
      const limitations = molestias?.length
        ? `Molestias en: ${molestias.join(", ").toLowerCase()}.`
        : "";
      const result = await startRoutineGeneration({
        daysPerWeek: Number(days),
        sessionMinutes: Number(minutes),
        sport,
        lagging,
        level,
        equipment,
        limitations,
        emphasis: [],
        notes,
        name: nombre.trim() || undefined,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setRoutineJob(result.job);
      router.push(GENERATING_HREF);
    });

  const toggle = <T extends string>(list: T[], v: T) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const resumenFilas: { paso: Paso; label: string; value: string }[] = [
    { paso: "dias", label: "Días de pesas", value: days ?? "—" },
    {
      paso: "minutos",
      label: "Minutos por sesión",
      value: minutes ? `${minutes} min` : "—",
    },
    {
      paso: "deporte",
      label: "Además de pesas",
      value: SPORTS.find((o) => o.id === sport)?.label ?? "—",
    },
    {
      paso: "nivel",
      label: "Experiencia",
      value: NIVELES.find((n) => n.id === level)?.label ?? "—",
    },
    {
      paso: "equipo",
      label: "Equipo",
      value:
        EQUIPOS.filter((e) => equipment.includes(e.id))
          .map((e) => e.label)
          .join(", ") || "—",
    },
    {
      paso: "molestias",
      label: "Lesiones o molestias",
      value: molestias?.length ? molestias.join(", ") : "Ninguna",
    },
    {
      paso: "rezagado",
      label: "Grupo rezagado",
      value: LAGGING.find((o) => o.id === lagging)?.label ?? "—",
    },
    {
      paso: "notas",
      label: "Notas para la IA",
      value: cleanNotes(notes) || "Sin notas",
    },
  ];

  let cuerpo: React.ReactNode;
  switch (paso.id) {
    case "dias":
      cuerpo = (
        <div className="m-grid-2" role="radiogroup" aria-label={paso.title}>
          {DIAS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={days === d}
              className="m-q-day m-press"
              onClick={() => setDays(d)}
            >
              <span className="m-num">{d}</span>
              <span>días</span>
            </button>
          ))}
        </div>
      );
      break;
    case "minutos":
      cuerpo = (
        <div className="m-grid-2" role="radiogroup" aria-label={paso.title}>
          {MINUTOS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={minutes === m}
              className="m-q-day m-press"
              onClick={() => setMinutes(m)}
            >
              <span className="m-num">{m}</span>
              <span>min</span>
            </button>
          ))}
        </div>
      );
      break;
    case "deporte":
      cuerpo = (
        <div className="m-stack" role="radiogroup" aria-label={paso.title}>
          {SPORTS.map((o) => (
            <Opcion
              key={o.id}
              on={sport === o.id}
              radio
              onClick={() => setSport(o.id)}
              title={o.label}
              sub={SPORT_SUB[o.id]}
            />
          ))}
        </div>
      );
      break;
    case "nivel":
      cuerpo = (
        <div className="m-stack" role="radiogroup" aria-label={paso.title}>
          {NIVELES.map((n) => (
            <Opcion
              key={n.id}
              on={level === n.id}
              radio
              onClick={() => setLevel(n.id)}
              title={n.label}
              sub={NIVEL_SUB[n.id]}
            />
          ))}
        </div>
      );
      break;
    case "equipo":
      cuerpo = (
        <div className="m-stack">
          {EQUIPOS.map((e) => (
            <Opcion
              key={e.id}
              on={equipment.includes(e.id)}
              onClick={() => setEquipment(toggle(equipment, e.id))}
              title={e.label}
            />
          ))}
        </div>
      );
      break;
    case "molestias":
      cuerpo = (
        <div className="m-stack">
          <Opcion
            on={molestias !== null && molestias.length === 0}
            onClick={() => setMolestias([])}
            title="Ninguna"
          />
          <div className="m-grid-2">
            {MOLESTIAS.map((m) => (
              <Opcion
                key={m}
                on={molestias?.includes(m) ?? false}
                onClick={() => setMolestias(toggle(molestias ?? [], m))}
                title={m}
              />
            ))}
          </div>
        </div>
      );
      break;
    case "rezagado":
      cuerpo = (
        <div className="m-stack" role="radiogroup" aria-label={paso.title}>
          {LAGGING.map((o) => (
            <Opcion
              key={o.id}
              on={lagging === o.id}
              radio
              onClick={() => setLagging(o.id)}
              title={o.label}
              sub={LAGGING_SUB[o.id]}
            />
          ))}
        </div>
      );
      break;
    case "notas":
      cuerpo = (
        <div className="m-stack">
          <label className="m-field">
            <span>Tus notas (opcional)</span>
            <textarea
              className="m-input"
              rows={5}
              maxLength={NOTES_MAX_LENGTH}
              value={notes}
              onChange={(ev) => setNotes(ev.target.value)}
              placeholder={NOTES_PLACEHOLDER}
            />
          </label>
          {aiEnabled && cleanNotes(notes) && !analysisFresh ? (
            <button
              type="button"
              className="m-btn m-press"
              disabled={analyzing}
              aria-busy={analyzing}
              onClick={() =>
                startAnalyzing(async () => {
                  const result = await saveMethodNotes(notes);
                  if ("error" in result) {
                    toast.error(result.error);
                    return;
                  }
                  setAnalysis(result.analysis);
                  if (!result.analysis)
                    toast.error(
                      "La IA no pudo analizarlas ahora. Las usará igual.",
                    );
                })
              }
            >
              <Sparkles size={16} aria-hidden="true" />
              {analyzing ? "Analizando…" : "Ver cómo lo aplica el método"}
            </button>
          ) : null}
          {analysisFresh ? <NotesInsights analysis={analysis} /> : null}
        </div>
      );
      break;
    case "resumen":
      cuerpo = (
        <div className="m-stack">
          <label className="m-stack" style={{ gap: 6 }}>
            <span className="m-list-row-sub">
              Nombre de la rutina (opcional)
            </span>
            <input
              className="m-input"
              value={nombre}
              maxLength={80}
              placeholder="Si lo dejas vacío, la IA le pone uno"
              onChange={(e) => setNombre(e.target.value)}
            />
          </label>
          <ul className="m-q-summary">
            {resumenFilas.map((f) => (
              <li key={f.paso}>
                <button
                  type="button"
                  className="m-q-summary-row m-press"
                  onClick={() => {
                    setDesdeResumen(true);
                    ir(PASOS.findIndex((p) => p.id === f.paso));
                  }}
                >
                  <span className="m-list-row-main">
                    <span className="m-list-row-sub">{f.label}</span>
                    <span className="m-list-row-title">{f.value}</span>
                  </span>
                  <Pencil size={16} aria-hidden="true" className="m-chevron" />
                  <span className="sr-only">Editar</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="m-notice" data-tone="ia">
            <Info size={18} aria-hidden="true" style={{ flex: "none" }} />
            <span>
              Esta rutina la arma una IA y quedará marcada como tal. No
              reemplaza a un coach ni a un profesional de salud.
            </span>
          </div>
        </div>
      );
      break;
  }

  return (
    <div className="m-screen" data-m-fullscreen="" style={{ paddingBottom: 0 }}>
      <div className="m-step-head">
        <button
          type="button"
          aria-label={i === 0 ? "Volver" : "Paso anterior"}
          className="m-icon-btn m-press"
          onClick={atras}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div style={{ flex: 1 }}>
          <div className="m-sub">
            Paso <span className="m-num">{i + 1}</span> de{" "}
            <span className="m-num">{PASOS.length}</span>
          </div>
          <div
            className="m-progress"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={PASOS.length}
            aria-valuenow={i + 1}
            aria-label="Avance del cuestionario"
          >
            <div style={{ width: `${((i + 1) / PASOS.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="m-q-viewport">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={paso.id}
            className="m-body"
            custom={dir}
            variants={{
              enter: (d: number) =>
                reduce ? { opacity: 0 } : { x: d * 48, opacity: 0 },
              center: { x: 0, opacity: 1 },
              exit: (d: number) =>
                reduce ? { opacity: 0 } : { x: d * -48, opacity: 0 },
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={
              reduce
                ? { duration: 0.15 }
                : { type: "spring", bounce: 0, duration: 0.4 }
            }
          >
            <div className="m-stack" style={{ gap: 6 }}>
              <h1 className="m-title">{paso.title}</h1>
              <p className="m-sheet-text">{paso.help}</p>
            </div>
            {cuerpo}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="m-step-foot">
        {paso.id === "resumen" ? (
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            disabled={!aiEnabled || pending}
            onClick={submit}
          >
            {pending
              ? "Empezando…"
              : aiEnabled
                ? "Crear rutina"
                : "IA no disponible ahora"}
          </button>
        ) : (
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            disabled={!respondido[paso.id]}
            onClick={siguiente}
          >
            {desdeResumen ? "Listo" : "Siguiente"}
          </button>
        )}
      </div>
    </div>
  );
}

/** Opcion grande y tocable; con `radio` se comporta como radio. */
function Opcion({
  on,
  onClick,
  title,
  sub,
  radio,
  disabled,
}: {
  on: boolean;
  onClick: () => void;
  title: string;
  sub?: string;
  radio?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role={radio ? "radio" : undefined}
      aria-checked={radio ? on : undefined}
      aria-pressed={radio ? undefined : on}
      className="m-q-option m-press"
      disabled={disabled}
      onClick={onClick}
    >
      <span className="m-list-row-main">
        <span className="m-q-option-title">{title}</span>
        {sub && <span className="m-list-row-sub">{sub}</span>}
      </span>
      <span className="m-q-check" aria-hidden="true">
        {on && <Check size={14} strokeWidth={3} />}
      </span>
    </button>
  );
}
