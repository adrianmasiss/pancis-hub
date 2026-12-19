"use client";

import { useContext, useEffect, useState } from "react";
import {
  GROUP_LABEL,
  PICKABLE_GROUPS,
  type VolumeGroup,
} from "@/features/method/lib/routine-actions";
import {
  exercisesForGroup,
  type ExercisePick,
} from "@/features/training/routine-guide-actions";
import { capital, musculo } from "@/features/training/components/training-ui";
import { triggerHaptic } from "@/lib/haptics";
import { ExerciseThumb } from "./guide-ui";
import { GuidePrefetch } from "./use-routine-guide";

/**
 * Elegir un ejercicio de cualquier músculo: los grupos arriba (los que van
 * bajos o sin cubrir, marcados) y debajo los ejercicios de ese grupo que la
 * persona puede hacer con su equipo y sus molestias, con su imagen.
 */
export function MusclePicker({
  onPick,
  exclude = [],
  warnGroups = [],
  initialGroup = null,
  selectedId = null,
}: {
  onPick: (pick: ExercisePick) => void;
  exclude?: string[];
  /** Grupos bajo la meta o sin cubrir: se marcan para elegirlos primero. */
  warnGroups?: string[];
  initialGroup?: string | null;
  selectedId?: string | null;
}) {
  const [group, setGroup] = useState<string | null>(
    initialGroup ?? warnGroups[0] ?? null,
  );
  const excludeKey = exclude.join(",");
  const reqKey = `${group}|${excludeKey}`;
  // Lo encontrado, atado a lo que se pidió: una respuesta vieja no se cuela.
  const [found, setFound] = useState<{
    key: string;
    results: ExercisePick[];
    failed: boolean;
  }>();

  useEffect(() => {
    if (!group) return;
    let alive = true;
    void exercisesForGroup({
      group,
      exclude: excludeKey ? excludeKey.split(",") : [],
    }).then((r) => {
      if (!alive) return;
      setFound(
        "error" in r
          ? { key: reqKey, results: [], failed: true }
          : { key: reqKey, results: r.results, failed: false },
      );
    });
    return () => {
      alive = false;
    };
  }, [group, excludeKey, reqKey]);
  const results = found?.key === reqKey ? found.results : null;
  const failed = found?.key === reqKey && found.failed;

  const warn = new Set(warnGroups);
  const order = [
    ...PICKABLE_GROUPS.filter((g) => warn.has(g)),
    ...PICKABLE_GROUPS.filter((g) => !warn.has(g)),
  ];

  return (
    <div className="m-stack">
      <div
        className="m-group-chips"
        role="group"
        aria-label="Músculo del ejercicio nuevo"
      >
        {order.map((g) => (
          <button
            key={g}
            type="button"
            className="m-filter m-press"
            aria-pressed={group === g}
            data-warn={warn.has(g) ? "" : undefined}
            onClick={() => {
              triggerHaptic("selection");
              setGroup(g);
            }}
          >
            {capital(GROUP_LABEL[g as VolumeGroup])}
          </button>
        ))}
      </div>
      {warnGroups.length > 0 && (
        <p className="m-sub" style={{ fontSize: 12 }}>
          Con borde ámbar: músculos bajo su meta o sin cubrir esta semana.
        </p>
      )}
      {!group ? (
        <p className="m-sub">Elige un músculo para ver sus ejercicios.</p>
      ) : results === null ? (
        <p className="m-sub" role="status">
          Buscando ejercicios que puedes hacer con tu equipo…
        </p>
      ) : results.length === 0 ? (
        <p className="m-sub">
          {failed
            ? "No pudimos cargar los ejercicios. Intenta de nuevo."
            : "Con tu equipo y tus molestias no hay ejercicios de este músculo."}
        </p>
      ) : (
        <div className="m-stack" role="list" aria-label="Ejercicios">
          {results.map((r) => (
            <PickRow
              key={r.id}
              pick={r}
              selected={selectedId === r.id}
              onPick={() => onPick(r)}
            />
          ))}
          <p className="m-sub" style={{ fontSize: 12 }}>
            Solo ejercicios que puedes hacer con el equipo de tu inventario.
          </p>
        </div>
      )}
    </div>
  );
}

/** Una opción con su imagen, músculos y equipo. */
export function PickRow({
  pick,
  selected = false,
  onPick,
  trail,
}: {
  pick: {
    id?: string;
    name: string;
    primaryMuscle: string;
    secondaryMuscles: string[];
    equipment: string | null;
    image?: string | null;
  };
  selected?: boolean;
  onPick: () => void;
  trail?: React.ReactNode;
}) {
  const muscles = [pick.primaryMuscle, ...pick.secondaryMuscles.slice(0, 2)]
    .filter(Boolean)
    .map((m) => capital(musculo(m)));
  const prefetch = useContext(GuidePrefetch);
  return (
    <button
      type="button"
      role="listitem"
      className="m-option m-press"
      data-thumb=""
      aria-current={selected ? "true" : undefined}
      // Al apoyar el dedo ya se piden sus datos: al soltar, la vista previa
      // suele estar lista.
      onPointerDown={() => pick.id && prefetch?.(pick.id)}
      onClick={onPick}
    >
      <ExerciseThumb src={pick.image} />
      <span className="m-list-row-main">
        <span className="m-list-row-title">{pick.name}</span>
        <span className="m-list-row-sub">
          {[muscles.join(" · "), pick.equipment && capital(pick.equipment)]
            .filter(Boolean)
            .join(" — ")}
        </span>
      </span>
      {trail}
    </button>
  );
}
