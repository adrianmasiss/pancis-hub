"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  confirmProposal,
  discardProposal,
  editProposal,
  sendPlanChat,
  setProposalScope,
  startCoachReview,
  undoProposal,
  type PlanChatState,
  type ProposalView,
} from "@/features/method/plan-chat-actions";
import { FormScreen } from "@/mobile/ui/form-screen";

const n = (x: number) =>
  Math.round(x).toLocaleString("es-ES", { useGrouping: "always" });
const PLAN = "/nutricion?vista=plan";

/**
 * Chat del plan (Guía §16): anclado a la dieta activa. La IA conversa y
 * propone; el código calcula, valida y muestra la tarjeta con el antes y el
 * después. Nada se aplica sin Confirmar (botón o un «sí» a la pregunta).
 */
export function PlanChat({
  initial,
  phone,
  coachReview,
}: {
  initial: PlanChatState;
  phone: boolean;
  /** Recién importado de un coach: arranca con la revisión (§6). */
  coachReview: boolean;
}) {
  const [state, setState] = useState(initial);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const run = (
    fn: () => Promise<PlanChatState | { error: string }>,
    after?: (s: PlanChatState) => void,
  ) =>
    start(async () => {
      const r = await fn();
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      const prev = state;
      setState(r);
      after?.(r);
      // Recién aplicada (botón o «sí» escrito): aviso con Deshacer (§16.5).
      const applied = Object.values(r.proposals).find(
        (p) =>
          p.status === "confirmada" &&
          prev.proposals[p.id]?.status === "abierta",
      );
      if (applied) {
        router.refresh();
        toast.success(
          applied.scope === "hoy"
            ? "Cambio guardado solo para hoy"
            : "Plan actualizado",
          {
            duration: 10_000,
            action: {
              label: "Deshacer",
              onClick: () =>
                run(() =>
                  undoProposal({
                    templateId: r.templateId,
                    proposalId: applied.id,
                  }),
                ),
            },
          },
        );
      }
    });

  useEffect(() => {
    if (coachReview && !started.current && state.messages.length === 0) {
      started.current = true;
      run(() => startCoachReview({ templateId: state.templateId }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [state.messages.length]);

  const send = () => {
    const message = text.trim();
    if (!message) return;
    setText("");
    run(() => sendPlanChat({ templateId: state.templateId, message }));
  };

  // La tarjeta va en el último mensaje que la nombra.
  const lastFor = new Map<string, string>();
  for (const m of state.messages)
    if (m.proposalId) lastFor.set(m.proposalId, m.id);

  const body = (
    <div className="pc">
      <p className="pc-anchor">
        Hablando sobre: <strong>{state.planName}</strong> · v{state.version}
      </p>
      {state.messages.length === 0 && !pending && (
        <div className="pc-empty">
          <p>
            Pregunta por qué tu plan está armado así o pide un cambio: «¿por qué
            100 g de pollo?», «cambia el arroz de la cena por papa», «agrega un
            snack antes de dormir». Nada se aplica hasta que confirmes.
          </p>
        </div>
      )}
      <ol className="pc-messages">
        {state.messages.map((m) => (
          <li key={m.id} data-role={m.role}>
            <p className="pc-bubble">{m.content}</p>
            {m.proposalId &&
              lastFor.get(m.proposalId) === m.id &&
              state.proposals[m.proposalId] && (
                <ProposalCard
                  p={state.proposals[m.proposalId]!}
                  planName={state.planName}
                  pending={pending}
                  onConfirm={() =>
                    run(() =>
                      confirmProposal({
                        templateId: state.templateId,
                        proposalId: m.proposalId!,
                      }),
                    )
                  }
                  onScope={(scope) =>
                    run(() =>
                      setProposalScope({
                        templateId: state.templateId,
                        proposalId: m.proposalId!,
                        scope,
                      }),
                    )
                  }
                  onDiscard={() =>
                    run(() =>
                      discardProposal({
                        templateId: state.templateId,
                        proposalId: m.proposalId!,
                      }),
                    )
                  }
                  onEdit={(grams) =>
                    run(() =>
                      editProposal({
                        templateId: state.templateId,
                        proposalId: m.proposalId!,
                        grams,
                      }),
                    )
                  }
                />
              )}
          </li>
        ))}
        {pending && (
          <li data-role="assistant">
            <p className="pc-bubble pc-typing">Pensando…</p>
          </li>
        )}
      </ol>
      <div ref={endRef} />
    </div>
  );

  const composer = (
    <form
      className="pc-composer"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <textarea
        className="mq-input pc-input"
        rows={1}
        maxLength={800}
        value={text}
        placeholder={
          state.aiEnabled
            ? "Escribe tu pregunta o el cambio…"
            : "El chat con IA no está disponible ahora"
        }
        disabled={!state.aiEnabled}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
      />
      <button
        type="submit"
        className="pc-send"
        disabled={pending || !text.trim()}
      >
        Enviar
      </button>
    </form>
  );

  if (phone)
    return (
      <FormScreen
        title="Chat del plan"
        back={PLAN}
        backLabel="Volver al plan"
        footer={composer}
      >
        {body}
      </FormScreen>
    );
  return (
    <div className="pc-desktop">
      {body}
      {composer}
    </div>
  );
}

function ProposalCard({
  p,
  planName,
  pending,
  onConfirm,
  onDiscard,
  onEdit,
  onScope,
}: {
  p: ProposalView;
  planName: string;
  pending: boolean;
  onConfirm: () => void;
  onScope: (scope: "base" | "hoy") => void;
  onDiscard: () => void;
  onEdit: (g: { comida: number; foodId: string; grams: number }[]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [grams, setGrams] = useState(() =>
    p.editable.map((e) => ({ ...e, value: String(e.grams) })),
  );
  const open = p.status === "abierta";
  const failed = p.checks.filter((c) => !c.ok);
  const row = (label: string, a: number, b: number, unit = "") => (
    <tr>
      <td>{label}</td>
      <td>
        {n(a)}
        {unit}
      </td>
      <td>
        {n(b)}
        {unit}
      </td>
    </tr>
  );
  const fatPct = (x: { f: number; kcal: number }) =>
    x.kcal ? (x.f * 9 * 100) / x.kcal : 0;

  return (
    <div className="pc-card" data-level={p.level} data-status={p.status}>
      <p className="pc-card-head">
        {p.status === "confirmada"
          ? p.scope === "hoy"
            ? `Aplicado solo hoy${p.dayDate ? ` · ${new Date(`${p.dayDate}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}` : ""}`
            : `Aplicado · v${p.versionBefore} → v${p.versionAfter}`
          : p.status === "descartada"
            ? "Propuesta descartada"
            : `Cambio propuesto · ${planName}`}
      </p>
      {open && (
        <div
          className="pc-scope"
          role="radiogroup"
          aria-label="Alcance del cambio"
        >
          {(
            [
              ["base", "Plan base"],
              ["hoy", "Solo hoy"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={p.scope === v}
              className="pc-scope-opt"
              disabled={pending || (v === "hoy" && !p.canToday)}
              onClick={() => p.scope !== v && onScope(v)}
            >
              {label}
            </button>
          ))}
          <span className="pc-scope-note">
            {p.scope === "hoy"
              ? "Solo cambia lo de hoy; tu plan sigue igual y no se crea versión."
              : p.canToday
                ? "Cambia tu plan de todos los días y guarda una versión."
                : "Agregar un alimento solo se puede en el plan base."}
          </span>
        </div>
      )}
      <ul className="pc-lines">
        {p.lines.map((l, i) => (
          <li key={i}>
            <span className="pc-meal">{l.meal}</span>{" "}
            {l.before === null ? (
              <>
                + {n(l.after!)} g de {l.name.toLowerCase()}
              </>
            ) : l.after === null ? (
              <>
                − {n(l.before)} g de {l.name.toLowerCase()}
              </>
            ) : (
              <>
                {l.name}: {n(l.before)} → {n(l.after)} g
              </>
            )}
          </li>
        ))}
      </ul>
      {p.errors.length > 0 && <p className="pc-warn">{p.errors.join(" ")}</p>}
      <div>
        <table className="pc-table">
          <thead>
            <tr>
              <th scope="col">Totales</th>
              <th scope="col">Antes</th>
              <th scope="col">Después</th>
            </tr>
          </thead>
          <tbody>
            {row("kcal", p.before.kcal, p.after.kcal)}
            {row("Proteína", p.before.p, p.after.p, " g")}
            {row("Carbohidratos", p.before.c, p.after.c, " g")}
            {row("Grasa", p.before.f, p.after.f, " g")}
            {row("Grasa %", fatPct(p.before), fatPct(p.after), " %")}
            {row("Fibra", p.before.fiber, p.after.fiber, " g")}
          </tbody>
        </table>
      </div>
      {open &&
        (failed.length === 0 ? (
          <p className="pc-ok">✓ Cumple la lista de control del método.</p>
        ) : (
          <ul className="pc-fails">
            {failed.map((c) => (
              <li key={c.id}>
                {c.label}: {c.detail}
              </li>
            ))}
          </ul>
        ))}
      {open && p.level === "fuera" && (
        <p className="pc-warn">
          Fuera del método: se puede aplicar, pero el plan queda marcado.
        </p>
      )}
      {open && p.level === "guardarrail" && (
        <p className="pc-danger">
          Choca con un límite de seguridad del método: no se puede aplicar.
          Pídeme la alternativa más cercana que sí cumple.
        </p>
      )}
      {p.reason && <p className="pc-why">Por qué: {p.reason}</p>}

      {open && editing && (
        <div className="pc-edit">
          {grams.map((g, i) => (
            <label key={`${g.comida}-${g.foodId}`}>
              <span>{g.name}</span>
              <input
                className="mq-input"
                inputMode="numeric"
                value={g.value}
                onChange={(e) =>
                  setGrams((all) =>
                    all.map((x, k) =>
                      k === i
                        ? { ...x, value: e.target.value.replace(/[^\d]/g, "") }
                        : x,
                    ),
                  )
                }
              />
              <span>g</span>
            </label>
          ))}
          <button
            type="button"
            className="pc-btn"
            disabled={pending}
            onClick={() => {
              onEdit(
                grams
                  .filter((g) => Number(g.value) > 0)
                  .map((g) => ({
                    comida: g.comida,
                    foodId: g.foodId,
                    grams: Number(g.value),
                  })),
              );
              setEditing(false);
            }}
          >
            Recalcular
          </button>
        </div>
      )}

      {open && (
        <div className="pc-actions">
          {p.level !== "guardarrail" && (
            <button
              type="button"
              className="pc-btn"
              data-primary=""
              disabled={pending || p.errors.length > 0}
              onClick={onConfirm}
            >
              Confirmar
            </button>
          )}
          {p.editable.length > 0 && (
            <button
              type="button"
              className="pc-btn"
              disabled={pending}
              onClick={() => setEditing((v) => !v)}
            >
              Editar
            </button>
          )}
          <button
            type="button"
            className="pc-btn"
            disabled={pending}
            onClick={onDiscard}
          >
            Descartar
          </button>
        </div>
      )}
    </div>
  );
}
