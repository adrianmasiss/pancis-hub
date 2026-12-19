"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import reglas from "@/features/method/reglas.json";
import { createManualRoutine } from "@/features/training/routine-guide-actions";
import { FormScreen } from "@/mobile/ui/form-screen";
import { Sheet } from "@/mobile/ui/sheet";
import { triggerHaptic } from "@/lib/haptics";
import { ExerciseThumb, GuidePanel, guideHeadline } from "./guide-ui";
import {
  ExerciseValuesSheet,
  ReplaceScreen,
  scheme,
  type CatalogPick,
  type ExerciseValues,
} from "./routine-edit-kit";
import {
  toDraft,
  useRoutineGuide,
  valuesFor,
  warnGroupsOf,
  type GuideRow,
} from "./use-routine-guide";

const V = reglas.valores;
const [MIN_DAYS, MAX_DAYS] = V.dias_pesas_rango as [number, number];
/** Las reglas del método que se muestran como consejo al armar. */
const TIP_IDS = [
  "RUT-SPLIT-01",
  "RUT-FREC-01",
  "RUT-REDUND-01",
  "RUT-COBERTURA-01",
  "RUT-VOL-01",
];
const TIPS = reglas.reglas.filter((r) => TIP_IDS.includes(r.id));

type Row = CatalogPick & GuideRow & { key: string };
type Day = { name: string; rows: Row[] };

const dayName = (i: number) => `Día ${i + 1}`;

/**
 * Armar una rutina a mano: la persona elige cada ejercicio (solo lo que su
 * equipo permite) y la guía del método muestra en vivo las series por
 * músculo contra la meta, lo que falta, el tiempo y la lista 5.7. Guía, no
 * bloquea: la rutina queda bajo su responsabilidad.
 */
export function ManualBuilder({
  defaultDays,
}: {
  /** Los días de pesas de su perfil (dentro del rango del método). */
  defaultDays: number;
}) {
  const router = useRouter();
  const start = Math.min(MAX_DAYS, Math.max(MIN_DAYS, defaultDays));
  const [name, setName] = useState("");
  const [days, setDays] = useState<Day[]>(() =>
    Array.from({ length: start }, (_, i) => ({ name: dayName(i), rows: [] })),
  );
  const [adding, setAdding] = useState<number | null>(null);
  const [editing, setEditing] = useState<{ day: number; key: string } | null>(
    null,
  );
  const [confirm, setConfirm] = useState(false);
  const [saving, startSaving] = useTransition();
  const guideRef = useRef<HTMLDivElement>(null);

  const draft = toDraft(days);
  const live = useRoutineGuide(draft);
  const { guide } = live;
  const total = days.reduce((n, d) => n + d.rows.length, 0);

  const setRows = (d: number, f: (rows: Row[]) => Row[]) =>
    setDays((all) =>
      all.map((x, i) => (i === d ? { ...x, rows: f(x.rows) } : x)),
    );

  const resize = (n: number) => {
    triggerHaptic("selection");
    setDays((all) =>
      n > all.length
        ? [
            ...all,
            ...Array.from({ length: n - all.length }, (_, i) => ({
              name: dayName(all.length + i),
              rows: [],
            })),
          ]
        : all.slice(0, n),
    );
  };

  const add = (p: CatalogPick) => {
    if (adding === null) return;
    const d = adding;
    const key = `${p.id}-${Date.now()}`;
    setAdding(null);
    triggerHaptic("success");
    // Series, reps, RIR y descanso del método (RUT-VOL-01) con su «por qué»:
    // ya llegaron con la vista previa, así que la fila entra al instante.
    const { values, exact } = valuesFor(p, live.prescription);
    setRows(d, (rows) => [...rows, { ...p, ...values, key }]);
    if (!exact)
      void live.ensure([p.id]).then(() => {
        const v = live.prescription(p.id);
        if (v)
          setRows(d, (rows) =>
            rows.map((r) => (r.key === key ? { ...r, ...v } : r)),
          );
      });
  };

  /** El antes y el después de la semana si entra `p` en el día elegido. */
  const preview = async (p: CatalogPick) => {
    if (adding === null) return { error: "Elige un día." };
    await live.ensure([p.id]);
    const { values } = valuesFor(p, live.prescription);
    const after = days.map((d, i) =>
      i !== adding
        ? d
        : {
            ...d,
            rows: [
              ...d.rows,
              {
                ...p,
                ...values,
                key: "vista-previa",
              },
            ],
          },
    );
    return live.compare(draft, toDraft(after));
  };

  const move = (d: number, i: number, by: -1 | 1) => {
    triggerHaptic("selection");
    setRows(d, (rows) => {
      const next = [...rows];
      const [it] = next.splice(i, 1);
      next.splice(i + by, 0, it!);
      return next;
    });
  };

  const editRow = editing
    ? days[editing.day]?.rows.find((r) => r.key === editing.key)
    : undefined;

  const save = () =>
    startSaving(async () => {
      const r = await createManualRoutine({
        name: name.trim(),
        days: draft.filter((d) => d.exercises.length > 0),
      });
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      triggerHaptic("success");
      toast.success("Rutina guardada. Puedes editarla cuando quieras.");
      setConfirm(false);
      router.push("/entrenamiento?vista=rutinas");
      router.refresh();
    });

  const emptyDays = days.filter((d) => d.rows.length === 0).length;
  // Límite duro (§9.1): menos días de pesas no llegan al estímulo mínimo.
  const filledDays = days.length - emptyDays;
  const canSave = name.trim().length > 0 && filledDays >= MIN_DAYS;

  return (
    <FormScreen
      title="Armar rutina a mano"
      back="/entrenamiento?vista=rutinas"
      backLabel="Volver a rutinas"
    >
      <div className="m-builder m-stack" style={{ gap: 20 }}>
        <section className="m-card" data-size="sm">
          <span className="m-row" style={{ gap: 10, alignItems: "flex-start" }}>
            <ShieldCheck
              size={20}
              aria-hidden="true"
              style={{ flex: "none", color: "var(--m-accent-line)" }}
            />
            <span className="m-stack" style={{ gap: 6 }}>
              <strong style={{ fontSize: 15 }}>
                Tú eliges; el método te guía
              </strong>
              <span className="m-sub" style={{ fontSize: 13 }}>
                Mientras armas, la guía mide las series por músculo de la semana
                contra tu meta, el énfasis, los músculos sin cubrir, el tiempo
                de cada sesión y la lista de control del Método AMS. Solo te
                ofrece ejercicios que puedes hacer con tu equipo. Avisa, no
                bloquea: la rutina queda bajo tu responsabilidad.
              </span>
            </span>
          </span>
        </section>

        <label className="m-field">
          <span className="m-field-label">Nombre</span>
          <input
            className="m-input"
            value={name}
            maxLength={80}
            placeholder="Ej.: Torso y pierna"
            onChange={(ev) => setName(ev.target.value)}
          />
        </label>

        <div className="m-row" style={{ justifyContent: "space-between" }}>
          <span className="m-stack" style={{ gap: 2 }}>
            <strong style={{ fontSize: 15 }}>Días de pesas</strong>
            <span className="m-sub" style={{ fontSize: 12 }}>
              El método trabaja con {MIN_DAYS} a {MAX_DAYS} (RUT-DIAS-01).
            </span>
          </span>
          <span className="m-stepper" role="group" aria-label="Días de pesas">
            <button
              type="button"
              aria-label="Un día menos"
              disabled={days.length <= MIN_DAYS}
              onClick={() => resize(days.length - 1)}
            >
              <Minus size={18} aria-hidden="true" />
            </button>
            <span className="m-num" aria-live="polite">
              {days.length}
            </span>
            <button
              type="button"
              aria-label="Un día más"
              disabled={days.length >= MAX_DAYS}
              onClick={() => resize(days.length + 1)}
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </span>
        </div>

        {days.map((day, d) => (
          <section
            key={d}
            className="m-card m-stack"
            data-size="sm"
            aria-label={day.name || dayName(d)}
            style={{ gap: 10 }}
          >
            <div className="m-row" style={{ justifyContent: "space-between" }}>
              <input
                className="m-input"
                aria-label={`Nombre del día ${d + 1}`}
                value={day.name}
                maxLength={40}
                style={{ fontWeight: 700, maxWidth: 200 }}
                onChange={(ev) =>
                  setDays((all) =>
                    all.map((x, i) =>
                      i === d ? { ...x, name: ev.target.value } : x,
                    ),
                  )
                }
              />
              {guide?.minutes[d] ? (
                <span className="m-sub m-num" style={{ fontSize: 12 }}>
                  ~{guide.minutes[d]} min
                </span>
              ) : null}
            </div>
            {day.rows.length === 0 && (
              <p className="m-sub" style={{ fontSize: 13 }}>
                Sin ejercicios todavía.
              </p>
            )}
            {day.rows.map((r, i) => (
              <div key={r.key} className="m-row" style={{ gap: 10 }}>
                <button
                  type="button"
                  className="m-session-item m-press"
                  style={{ flex: 1, minWidth: 0, minHeight: 64, padding: 6 }}
                  onClick={() => setEditing({ day: d, key: r.key })}
                  aria-label={`${r.name}, ${scheme(r)}. Cambiar series y reps`}
                >
                  <ExerciseThumb src={r.image} size={48} />
                  <span className="m-list-row-main">
                    <span className="m-list-row-title">{r.name}</span>
                    <span className="m-list-row-sub m-num">{scheme(r)}</span>
                  </span>
                </button>
                <span className="m-stack" style={{ gap: 0 }}>
                  <button
                    type="button"
                    className="m-icon-btn m-press"
                    data-size="sm"
                    style={{ background: "transparent", height: 32, width: 36 }}
                    aria-label={`Subir ${r.name}`}
                    disabled={i === 0}
                    onClick={() => move(d, i, -1)}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="m-icon-btn m-press"
                    style={{ background: "transparent", height: 32, width: 36 }}
                    aria-label={`Bajar ${r.name}`}
                    disabled={i === day.rows.length - 1}
                    onClick={() => move(d, i, 1)}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                </span>
                <button
                  type="button"
                  className="m-icon-btn m-press"
                  style={{ background: "transparent", width: 40 }}
                  aria-label={`Quitar ${r.name}`}
                  onClick={() => {
                    triggerHaptic("selection");
                    setRows(d, (rows) => rows.filter((x) => x.key !== r.key));
                  }}
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="m-btn m-press"
              data-block=""
              onClick={() => setAdding(d)}
            >
              <Plus size={16} aria-hidden="true" />
              Agregar ejercicio a {day.name || dayName(d)}
            </button>
          </section>
        ))}

        <section
          ref={guideRef}
          className="m-card"
          aria-label="Guía del método"
          style={{ scrollMarginTop: 80 }}
        >
          <h2 className="m-card-title" style={{ marginBottom: 12 }}>
            Guía del método
          </h2>
          {guide ? (
            <GuidePanel
              guide={guide}
              dayNames={days.map((d, i) => d.name || dayName(i))}
              responsibility
            />
          ) : (
            <p className="m-sub" role="status">
              Calculando…
            </p>
          )}
        </section>

        <section className="m-stack" aria-labelledby="m-builder-tips">
          <h2 id="m-builder-tips" className="m-section">
            Consejos del método
          </h2>
          <ul className="m-builder-tips">
            {TIPS.map((t) => (
              <li key={t.id}>
                {t.texto} <small>({t.id})</small>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="m-builder-foot">
        {guide && (
          <button
            type="button"
            className="m-builder-summary m-press"
            onClick={() =>
              guideRef.current?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <span>{guideHeadline(guide)}</span>
            <ChevronRight
              size={16}
              aria-hidden="true"
              style={{ marginLeft: "auto" }}
            />
          </button>
        )}
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={!canSave}
          onClick={() => setConfirm(true)}
        >
          {!name.trim()
            ? "Ponle nombre para guardar"
            : total === 0
              ? "Agrega ejercicios para guardar"
              : filledDays < MIN_DAYS
                ? `Agrega ejercicios en al menos ${MIN_DAYS} días`
                : "Revisar y guardar"}
        </button>
      </div>

      <ReplaceScreen
        open={adding !== null}
        onClose={() => setAdding(null)}
        source={null}
        title={`Agregar a ${adding !== null ? days[adding]?.name || dayName(adding) : ""}`}
        onPick={add}
        preview={preview}
        prefetch={live.prefetch}
        warnGroups={warnGroupsOf(guide)}
        exclude={
          adding !== null ? (days[adding]?.rows.map((r) => r.id) ?? []) : []
        }
        feasibleOnly
      />

      {editRow && editing && (
        <ExerciseValuesSheet
          open
          onClose={() => setEditing(null)}
          name={editRow.name}
          values={editRow}
          description="Vienen del método; ajústalas si lo necesitas."
          onChange={(v: ExerciseValues) =>
            setRows(editing.day, (rows) =>
              rows.map((r) => (r.key === editing.key ? { ...r, ...v } : r)),
            )
          }
        />
      )}

      <Sheet
        open={confirm}
        onOpenChange={setConfirm}
        title="Guardar tu rutina"
        description="Revisa lo que dice la guía antes de guardar."
      >
        {guide && (
          <p className="m-sub" style={{ fontWeight: 600 }}>
            {guideHeadline(guide)}
          </p>
        )}
        {guide && guide.uncovered.length > 0 && (
          <p className="m-sub">
            Quedan sin cubrir: {guide.uncovered.join(", ")}.
          </p>
        )}
        {emptyDays > 0 && (
          <p className="m-sub">
            {emptyDays === 1
              ? "Un día no tiene ejercicios y no se guardará."
              : `${emptyDays} días no tienen ejercicios y no se guardarán.`}
          </p>
        )}
        <p className="m-guide-resp">
          Armaste esta rutina tú, con la guía del Método AMS como apoyo. Lo que
          decidiste fuera de lo que recomienda la guía queda bajo tu
          responsabilidad. Podrás editarla, preguntarle al chat o pedir una con
          IA cuando quieras.
        </p>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={saving}
          onClick={save}
        >
          {saving ? "Guardando…" : "Entiendo, guardar rutina"}
        </button>
        <button
          type="button"
          className="m-btn"
          data-variant="ghost"
          data-block=""
          onClick={() => setConfirm(false)}
        >
          Seguir armando
        </button>
      </Sheet>
    </FormScreen>
  );
}
