"use client";

import { useState, useTransition } from "react";
import type { RoutineCheck } from "@/features/method/lib/routine";
import { useRouter } from "next/navigation";
import { Reorder, useDragControls } from "motion/react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronLeft,
  GripVertical,
  Dumbbell,
  Pencil,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { savePlanEdits } from "@/features/training/plan-edit-actions";
import { guideDraft } from "@/features/training/routine-guide-actions";
import reglas from "@/features/method/reglas.json";
import type { PlanDetail } from "@/features/training/queries";
import { triggerHaptic } from "@/lib/haptics";
import { goBack } from "@/mobile/ui/back-button";
import { Sheet } from "@/mobile/ui/sheet";
import { SwipeRow } from "@/mobile/ui/swipe-row";
import {
  ExerciseValuesSheet,
  ReplaceScreen,
  musclesOf,
  scheme,
  type CatalogPick,
  type ExerciseValues,
} from "./routine-edit-kit";
import { dayTitle } from "./week-data";
import { ExerciseThumb, GuidePanel, guideHeadline } from "./guide-ui";
import {
  prescriptionOf,
  toDraft,
  useRoutineGuide,
  warnGroupsOf,
} from "./use-routine-guide";

type Row = CatalogPick &
  ExerciseValues & {
    /** Clave estable en pantalla (la fila guardada o una nueva). */
    key: string;
    /** La fila de `workout_plan_exercises`; nueva, sin id. */
    rowId?: string;
    /** Rangos y «por qué» del motor (para la guía). */
    rirMin?: number | null;
    rirMax?: number | null;
    restMin?: number | null;
    restMax?: number | null;
    notes?: string | null;
  };

type Day = {
  id: string;
  title: string;
  /** Nombre propio del dia (vacio: se titula por sus musculos). */
  name: string;
  rows: Row[];
};

const BACK = "/entrenamiento?vista=rutinas";

function fromPlan(plan: PlanDetail): Day[] {
  return plan.days.map((d) => ({
    id: d.id,
    title: dayTitle(d),
    name: d.name?.trim() ?? "",
    rows: d.exercises.map((e) => ({
      key: e.id,
      rowId: e.id,
      id: e.exerciseId,
      name: e.name,
      primaryMuscle: e.primaryMuscle,
      secondaryMuscles: e.secondaryMuscles,
      equipment: e.equipment,
      sets: e.sets,
      repsMin: e.repsMin,
      repsMax: e.repsMax,
      rir: e.rir,
      restSeconds: e.restSeconds,
      rirMin: e.rirMin,
      rirMax: e.rirMax,
      restMin: e.restMin,
      restMax: e.restMax,
      notes: e.notes,
    })),
  }));
}

/** Lo que cambio frente a lo guardado, para la confirmacion. */
function changesOf(before: Day[], after: Day[], renamed: boolean) {
  let added = 0;
  let dayNames = 0;
  let removed = 0;
  let replaced = 0;
  let edited = 0;
  let moved = 0;
  for (const [i, day] of after.entries()) {
    if (before[i]!.name !== day.name.trim()) dayNames++;
    const old = before[i]!.rows;
    const oldById = new Map(old.map((r) => [r.rowId, r]));
    const keep = new Set(day.rows.map((r) => r.rowId));
    removed += old.filter((r) => !keep.has(r.rowId)).length;
    const ordenViejo = old.filter((r) => keep.has(r.rowId)).map((r) => r.key);
    const ordenNuevo = day.rows.filter((r) => r.rowId).map((r) => r.key);
    if (ordenViejo.join() !== ordenNuevo.join()) moved++;
    for (const r of day.rows) {
      const o = r.rowId ? oldById.get(r.rowId) : undefined;
      if (!o) added++;
      else if (o.id !== r.id) replaced++;
      else if (scheme(o) !== scheme(r)) edited++;
    }
  }
  const partes = [
    renamed && "nombre de la rutina",
    dayNames &&
      `${dayNames} ${dayNames === 1 ? "día renombrado" : "días renombrados"}`,
    replaced &&
      `${replaced} ${replaced === 1 ? "reemplazado" : "reemplazados"}`,
    added && `${added} ${added === 1 ? "agregado" : "agregados"}`,
    removed && `${removed} ${removed === 1 ? "eliminado" : "eliminados"}`,
    edited && `${edited} con series o reps nuevas`,
    moved && "orden cambiado",
  ].filter(Boolean) as string[];
  return partes;
}

/**
 * El estado de una edicion de rutina: los dias con sus ejercicios, lo que
 * cambio y lo que se abre encima (valores, reemplazo, confirmar). Todo es
 * local hasta «Guardar», que confirma (y avisa si es la rutina del coach).
 * Lo de antes queda en Versiones. Lo usan la pantalla completa y la edicion
 * en linea de Entrenar · Hoy.
 */
export function usePlanEditor(
  plan: PlanDetail,
  {
    onSaved,
    images = {},
  }: { onSaved: () => void; images?: Record<string, string> },
) {
  const [initial] = useState(() => fromPlan(plan));
  const [days, setDays] = useState(initial);
  const [name, setName] = useState(plan.name);
  const [editing, setEditing] = useState<{ day: number; key: string } | null>(
    null,
  );
  const [replacing, setReplacing] = useState<{
    day: number;
    key: string | null;
  } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [saving, startSaving] = useTransition();

  const cambios = changesOf(
    initial,
    days,
    Boolean(name.trim()) && name.trim() !== plan.name,
  );
  const dirty = cambios.length > 0;
  const coach = plan.origin === "coach";

  const setRows = (day: number, fn: (rows: Row[]) => Row[]) =>
    setDays((ds) =>
      ds.map((d, i) => (i === day ? { ...d, rows: fn(d.rows) } : d)),
    );
  const rowOf = (day: number, key: string | null) =>
    days[day]?.rows.find((r) => r.key === key) ?? null;

  const remove = (day: number, row: Row) => {
    const at = days[day]!.rows.indexOf(row);
    setRows(day, (rows) => rows.filter((r) => r.key !== row.key));
    toast(`${row.name} quitado`, {
      action: {
        label: "Deshacer",
        onClick: () =>
          setRows(day, (rows) => [
            ...rows.slice(0, at),
            row,
            ...rows.slice(at),
          ]),
      },
    });
  };

  /* La guía en vivo: series por músculo de la semana con lo editado. */
  const draft = toDraft(
    days.map((d) => ({ name: d.name || d.title, rows: d.rows })),
  );
  const { guide } = useRoutineGuide(draft);

  const pick = (p: CatalogPick) => {
    if (!replacing) return;
    const { day, key } = replacing;
    if (key) {
      setRows(day, (rows) =>
        rows.map((r) => (r.key === key ? { ...r, ...p, key: r.key } : r)),
      );
    } else {
      // Series, reps, RIR y descanso del método (RUT-VOL-01), no a ojo.
      const rowKey = `nuevo-${Date.now()}`;
      void prescriptionOf(p).then((v) =>
        setRows(day, (rows) => [...rows, { ...p, ...v, key: rowKey }]),
      );
    }
    triggerHaptic("success");
    setReplacing(null);
  };

  /** El antes y el después de la semana si entra `p`. */
  const preview = async (p: CatalogPick) => {
    if (!replacing) return { error: "No hay nada que cambiar." };
    const { day, key } = replacing;
    const after = days.map((d, i) =>
      i !== day
        ? d
        : {
            ...d,
            rows: key
              ? d.rows.map((r) => (r.key === key ? { ...r, id: p.id } : r))
              : [
                  ...d.rows,
                  {
                    ...p,
                    key: "vista-previa",
                    sets: reglas.valores.series_por_ejercicio.base,
                    repsMin: null,
                    repsMax: null,
                    rir: null,
                    restSeconds: null,
                  },
                ],
          },
    );
    const r = await guideDraft({
      days: toDraft(
        after.map((d) => ({ name: d.name || d.title, rows: d.rows })),
      ),
      before: draft,
    });
    if ("error" in r) return r;
    return r.comparison ?? { error: "No pudimos comparar." };
  };

  const save = () =>
    startSaving(async () => {
      const result = await savePlanEdits({
        planId: plan.id,
        name:
          name.trim() && name.trim() !== plan.name ? name.trim() : undefined,
        days: days.map((d, i) => ({
          dayId: d.id,
          name: d.name.trim() !== initial[i]!.name ? d.name.trim() : undefined,
          exercises: d.rows.map((r) => ({
            id: r.rowId,
            exerciseId: r.id,
            sets: r.sets,
            repsMin: r.repsMin,
            repsMax: r.repsMax,
            rir: r.rir,
            restSeconds: r.restSeconds,
          })),
        })),
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      triggerHaptic("success");
      toast.success("Rutina guardada. La anterior queda en Versiones.");
      setConfirm(false);
      onSaved();
    });

  const editRow = editing ? rowOf(editing.day, editing.key) : null;
  const replaceRow = replacing ? rowOf(replacing.day, replacing.key) : null;

  /** Los dias con sus filas: asa, foto, Cambiar/Editar y deslizar. */
  const lists = days.map((day, d) => (
    <section
      key={day.id}
      className="m-stack"
      aria-labelledby={`m-ed-${day.id}`}
    >
      <h2 id={`m-ed-${day.id}`} className="m-section">
        Día {d + 1}
      </h2>
      <input
        className="m-input"
        value={day.name}
        placeholder={day.title}
        maxLength={60}
        aria-label={`Nombre del día ${d + 1}`}
        onChange={(e) =>
          setDays((ds) =>
            ds.map((x, i) => (i === d ? { ...x, name: e.target.value } : x)),
          )
        }
      />
      <Reorder.Group
        as="ol"
        axis="y"
        values={day.rows}
        onReorder={(rows) => setRows(d, () => rows)}
        className="m-editor-list"
      >
        {day.rows.map((row) => (
          <EditorRow
            key={row.key}
            row={row}
            image={images[row.id] ?? row.image ?? undefined}
            onEdit={() => setEditing({ day: d, key: row.key })}
            onReplace={() => setReplacing({ day: d, key: row.key })}
            onDelete={() => remove(d, row)}
          />
        ))}
      </Reorder.Group>
      <button
        type="button"
        className="m-set-add m-press"
        onClick={() => setReplacing({ day: d, key: null })}
      >
        <Plus size={16} aria-hidden="true" />
        Agregar ejercicio
      </button>
    </section>
  ));

  const overlays = (
    <>
      {editRow && editing && (
        <ExerciseValuesSheet
          open
          onClose={() => setEditing(null)}
          name={editRow.name}
          values={editRow}
          onChange={(v) =>
            setRows(editing.day, (rows) =>
              rows.map((r) => (r.key === editRow.key ? { ...r, ...v } : r)),
            )
          }
        />
      )}

      <ReplaceScreen
        open={replacing !== null}
        onClose={() => setReplacing(null)}
        source={
          replaceRow
            ? {
                ...replaceRow,
                image: images[replaceRow.id] ?? replaceRow.image,
              }
            : null
        }
        title={replaceRow ? "Cambiar ejercicio" : "Agregar ejercicio"}
        onPick={pick}
        preview={preview}
        warnGroups={warnGroupsOf(guide)}
        exclude={
          replacing ? (days[replacing.day]?.rows.map((r) => r.id) ?? []) : []
        }
      />

      <Sheet
        open={confirm}
        onOpenChange={(o) => !o && setConfirm(false)}
        title="¿Guardar los cambios?"
        description={
          <>
            {cambios.join(" · ")}.{" "}
            {coach
              ? "Vas a modificar la rutina importada de tu coach; la original queda en Versiones."
              : "La versión anterior queda en Versiones."}
          </>
        }
        icon={
          coach ? (
            <span className="m-sheet-icon" data-tone="warn" aria-hidden="true">
              <AlertTriangle size={24} />
            </span>
          ) : undefined
        }
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={saving}
          onClick={save}
        >
          {saving ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          className="m-btn"
          data-variant="ghost"
          data-block=""
          onClick={() => setConfirm(false)}
        >
          Seguir editando
        </button>
      </Sheet>
    </>
  );

  return {
    cambios,
    dirty,
    coach,
    saving,
    guide,
    dayNames: days.map((d) => d.name || d.title),
    askSave: () => setConfirm(true),
    name,
    setName,
    lists,
    overlays,
  };
}

/** Lo que se pierde al salir sin guardar: guardar, descartar o seguir. */
export function DiscardSheet({
  open,
  cambios,
  onClose,
  onSave,
  onDiscard,
}: {
  open: boolean;
  cambios: string[];
  onClose: () => void;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Tienes cambios sin guardar"
      description={`${cambios.join(" · ")}.`}
    >
      <button
        type="button"
        className="m-btn m-press"
        data-variant="primary"
        data-block=""
        onClick={() => {
          onClose();
          onSave();
        }}
      >
        Guardar
      </button>
      <button
        type="button"
        className="m-btn m-press"
        data-variant="danger"
        data-block=""
        onClick={() => {
          onClose();
          onDiscard();
        }}
      >
        Descartar cambios
      </button>
      <button
        type="button"
        className="m-btn"
        data-variant="ghost"
        data-block=""
        onClick={onClose}
      >
        Seguir editando
      </button>
    </Sheet>
  );
}

/**
 * Editar rutina en el telefono, a pantalla completa (desde Rutinas): los
 * dias con sus ejercicios en lista. Cada uno se cambia, se edita con ruedas,
 * se reordena desde el asa y se borra deslizando.
 */
export function RoutineEditorMobile({
  plan,
  images,
  methodChecks = [],
  week = null,
}: {
  plan: PlanDetail;
  images?: Record<string, string>;
  /** Validador del Método AMS sobre la rutina guardada (Guía §7.4). */
  methodChecks?: RoutineCheck[];
  /** «Tu semana» con pasos y cardio (Guía §7.5), si la armó el generador. */
  week?: string | null;
}) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const ed = usePlanEditor(plan, {
    images,
    onSaved: () => {
      goBack(router, BACK);
      router.refresh();
    },
  });

  return (
    <div className="m-screen m-editor" data-m-fullscreen="">
      <header className="m-step-head">
        <button
          type="button"
          className="m-icon-btn m-press"
          aria-label="Volver a Rutinas"
          onClick={() => (ed.dirty ? setLeaving(true) : goBack(router, BACK))}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="m-list-row-main">
          <span style={{ fontSize: 17, fontWeight: 800 }}>Editar rutina</span>
          <span className="m-list-row-sub">{ed.name.trim() || plan.name}</span>
        </div>
      </header>

      <div className="m-body">
        {ed.coach && (
          <p className="m-notice" data-tone="warn">
            <AlertTriangle size={16} aria-hidden="true" />
            Es la rutina de tu coach: lo que cambies modifica la rutina
            importada. La original queda en Versiones.
          </p>
        )}
        <label className="m-stack" style={{ gap: 6 }}>
          <span className="m-section">Nombre de la rutina</span>
          <input
            className="m-input"
            value={ed.name}
            maxLength={80}
            onChange={(e) => ed.setName(e.target.value)}
          />
        </label>
        {ed.lists}
        <p className="m-sub" style={{ fontSize: 12, fontWeight: 500 }}>
          Arrastra desde el asa para reordenar; desliza a la izquierda para
          quitar.
        </p>
        {ed.guide && (
          <details className="m-card rut-checks" data-size="sm" open>
            <summary className="m-section">
              Guía en vivo · {guideHeadline(ed.guide)}
            </summary>
            <GuidePanel guide={ed.guide} dayNames={ed.dayNames} />
          </details>
        )}
        {methodChecks.length > 0 && (
          <details className="m-card rut-checks" data-size="sm">
            <summary className="m-section">
              Revisión del Método AMS ·{" "}
              {methodChecks.every((c) => c.ok)
                ? "cumple"
                : `${methodChecks.filter((c) => !c.ok).length} por revisar`}
            </summary>
            <ul>
              {methodChecks
                .filter(
                  (c) => c.id !== "RUT-FULLBODY-01" || c.detail !== "No aplica",
                )
                .map((c) => (
                  <li key={c.id} data-ok={c.ok ? "" : undefined}>
                    <strong>{c.label}</strong>: {c.detail}
                  </li>
                ))}
            </ul>
            <p className="m-sub">De la rutina guardada.</p>
          </details>
        )}
        {week && (
          <details className="m-card rut-checks" data-size="sm">
            <summary className="m-section">Tu semana: pasos y cardio</summary>
            <p className="rut-week">
              {week.replace("Tu semana (Método AMS):\n", "")}
            </p>
          </details>
        )}
      </div>

      <div className="m-editor-foot">
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={!ed.dirty || ed.saving}
          onClick={ed.askSave}
        >
          {ed.dirty ? "Guardar cambios" : "Sin cambios"}
        </button>
      </div>

      {ed.overlays}
      <DiscardSheet
        open={leaving}
        cambios={ed.cambios}
        onClose={() => setLeaving(false)}
        onSave={ed.askSave}
        onDiscard={() => goBack(router, BACK)}
      />
    </div>
  );
}

function EditorRow({
  row,
  image,
  onEdit,
  onReplace,
  onDelete,
}: {
  row: Row;
  image?: string;
  onEdit: () => void;
  onReplace: () => void;
  onDelete: () => void;
}) {
  const controls = useDragControls();
  const m = musclesOf(row);
  return (
    <SwipeRow
      className="m-editor-row"
      deleteLabel={`Quitar ${row.name}`}
      onDelete={onDelete}
      reorder={{ value: row, controls }}
    >
      <span className="m-editor-handle" data-drag-handle="" aria-hidden="true">
        <GripVertical size={18} />
      </span>
      <ExerciseThumb src={image} size={48} />
      <span className="m-editor-main">
        <span className="m-list-row-title">{row.name}</span>
        <span className="m-list-row-sub">
          <span className="m-num">{scheme(row)}</span>
          {m.primary ? ` · ${m.primary}` : ""}
        </span>
        <span className="m-editor-actions">
          <button
            type="button"
            className="m-btn m-press"
            data-size="sm"
            onClick={onReplace}
          >
            <ArrowLeftRight size={14} aria-hidden="true" />
            Cambiar
          </button>
          <button
            type="button"
            className="m-btn m-press"
            data-size="sm"
            onClick={onEdit}
          >
            <Pencil size={14} aria-hidden="true" />
            Editar
          </button>
        </span>
      </span>
    </SwipeRow>
  );
}

/** La foto del ejercicio en circulo, como la de perfil; sin foto, la pesa. */
export function ExerciseAvatar({ image }: { image?: string }) {
  return (
    <span className="m-ex-avatar" aria-hidden="true">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto del catalogo
        <img src={image} alt="" loading="lazy" />
      ) : (
        <Dumbbell size={16} strokeWidth={2} />
      )}
    </span>
  );
}
