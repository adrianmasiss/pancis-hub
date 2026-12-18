"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { toast } from "sonner";
import {
  searchSubstitutes,
  suggestSubstitutes,
  swapSessionExercise,
  undoSessionSwap,
  type SubstituteOption,
} from "@/features/training/session-swap-actions";
import {
  previewSessionSwap,
  type ExercisePick,
  type GuideComparison,
} from "@/features/training/routine-guide-actions";
import type { PlanExerciseView } from "@/features/training/queries";
import { Sheet } from "@/mobile/ui/sheet";
import { Segmented } from "@/mobile/ui/controls";
import { useSearch } from "@/mobile/ui/use-search";
import { VolumeDelta } from "./guide-ui";
import { MusclePicker, PickRow } from "./muscle-picker";

type Picked = {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string | null;
  image?: string | null;
  reason?: string;
  similarity?: number;
};

const fromOption = (o: SubstituteOption): Picked => ({
  ...o.exercise,
  reason: o.reason,
  similarity: o.similarity,
});
const fromPick = (p: ExercisePick): Picked => p;

/**
 * Cambiar solo hoy: sugerencias parecidas (de la IA si hay cuota; si no,
 * del motor) con su % de similitud, otro músculo (solo lo que su equipo
 * permite) y búsqueda, cada uno con su imagen. Al elegir se ve cómo cambian
 * las series por músculo de esta semana. La rutina original no cambia.
 */
export function SwapSheet({
  exercise: e,
  open,
  onOpenChange,
}: {
  exercise: PlanExerciseView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const originalId = e.daySwap?.exerciseId ?? e.exerciseId;
  const originalName = e.daySwap?.name ?? e.name;
  const [tab, setTab] = useState<"ia" | "musculo" | "buscar">("ia");
  const [suggestions, setSuggestions] = useState<SubstituteOption[] | null>(
    null,
  );
  const [byAi, setByAi] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [delta, setDelta] = useState<{
    id: string;
    comparison: GuideComparison | null;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open || suggestions) return;
    let alive = true;
    void suggestSubstitutes({ exerciseId: originalId }).then((r) => {
      if (!alive) return;
      if ("error" in r) {
        setSuggestions([]);
        toast.error(r.error);
        return;
      }
      setSuggestions(r.suggestions);
      setByAi(r.byAi);
    });
    return () => {
      alive = false;
    };
  }, [open, suggestions, originalId]);

  const results = useSearch(tab === "buscar" ? query : "", async (q) => {
    const r = await searchSubstitutes({ exerciseId: originalId, query: q });
    return "error" in r ? null : r.results;
  });

  /** Elegir: se marca y se calcula la semana con el cambio. */
  const choose = (p: Picked) => {
    setPicked(p);
    setDelta({ id: p.id, comparison: null });
    void previewSessionSwap({ planExerciseId: e.id, substituteId: p.id }).then(
      (r) =>
        setDelta((d) =>
          d?.id !== p.id
            ? d
            : "error" in r
              ? null
              : { id: p.id, comparison: r },
        ),
    );
  };

  const use = () =>
    picked &&
    startTransition(async () => {
      const result = await swapSessionExercise({
        planExerciseId: e.id,
        substituteId: picked.id,
        source: tab === "ia" ? "sugerencia" : "usuario",
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`Hoy: ${picked.name}. Tu rutina no cambia.`);
      onOpenChange(false);
      router.refresh();
    });

  const undo = () =>
    startTransition(async () => {
      const result = await undoSessionSwap({ planExerciseId: e.id });
      if (result.error) toast.error(result.error);
      else {
        onOpenChange(false);
        router.refresh();
      }
    });

  const list: Picked[] =
    tab === "ia"
      ? (suggestions ?? []).map(fromOption)
      : tab === "buscar"
        ? results.map(fromOption)
        : [];

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Cambiar solo por hoy"
      description={`Reemplaza ${originalName}. Tu rutina original no cambia.`}
    >
      <Segmented
        label="Origen de las opciones"
        value={tab}
        onChange={setTab}
        options={[
          { value: "ia", label: byAi ? "Sugerencias IA" : "Parecidos" },
          { value: "musculo", label: "Otro músculo" },
          { value: "buscar", label: "Buscar" },
        ]}
      />
      {tab === "buscar" && (
        <label className="m-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Buscar ejercicio</span>
          <input
            type="search"
            placeholder="Buscar ejercicio"
            value={query}
            autoFocus
            onChange={(ev) => setQuery(ev.target.value)}
          />
        </label>
      )}
      {tab === "musculo" ? (
        <MusclePicker
          onPick={(r) => choose(fromPick(r))}
          exclude={[originalId]}
          selectedId={picked?.id ?? null}
        />
      ) : (
        <div className="m-stack" role="list" aria-label="Opciones">
          {tab === "ia" && suggestions === null && (
            <p className="m-sub" role="status">
              Buscando opciones parecidas…
            </p>
          )}
          {list.map((o) => (
            <PickRow
              key={o.id}
              pick={o}
              selected={picked?.id === o.id}
              onPick={() => choose(o)}
              trail={
                o.similarity !== undefined && (
                  <span className="m-option-score">
                    <span className="m-num">{o.similarity}%</span>
                    <small>similitud</small>
                  </span>
                )
              }
            />
          ))}
          {tab === "buscar" &&
            query.trim().length >= 2 &&
            results.length === 0 && (
              <p className="m-sub">Sin resultados para «{query.trim()}».</p>
            )}
        </div>
      )}
      {tab === "ia" && byAi && (
        <p className="m-sub">
          Sugerencias hechas por IA según los músculos que trabaja el ejercicio.
        </p>
      )}

      {picked && (
        <div className="m-stack" aria-live="polite">
          <p className="m-sub" style={{ fontWeight: 600 }}>
            Elegido: {picked.name}
            {picked.reason ? ` — ${picked.reason}` : ""}
          </p>
          {delta?.comparison ? (
            <VolumeDelta comparison={delta.comparison} scope="esta semana" />
          ) : delta ? (
            <p className="m-sub" role="status">
              Calculando cómo cambian tus series de la semana…
            </p>
          ) : null}
        </div>
      )}

      <button
        type="button"
        className="m-btn m-press"
        data-variant="primary"
        data-block=""
        disabled={!picked || pending}
        onClick={use}
      >
        {pending
          ? "Cambiando…"
          : picked
            ? `Usar ${picked.name} hoy`
            : "Elige un ejercicio"}
      </button>
      {e.daySwap ? (
        <button
          type="button"
          className="m-btn"
          data-variant="ghost"
          data-block=""
          disabled={pending}
          onClick={undo}
        >
          Volver a {e.daySwap.name}
        </button>
      ) : (
        <button
          type="button"
          className="m-btn"
          data-variant="ghost"
          data-block=""
          onClick={() => onOpenChange(false)}
        >
          Cancelar
        </button>
      )}
    </Sheet>
  );
}
