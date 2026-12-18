"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  confirmRoutineProposal,
  discardRoutineProposal,
  recalculateRoutineChat,
  sendRoutineChat,
  undoRoutineProposal,
  type RoutineChatState,
} from "@/features/training/routine-chat-actions";
import type { RoutineProposalView } from "@/features/training/routine-chat";
import { FormScreen } from "@/mobile/ui/form-screen";
import "@/mobile/screens/training/guide.css";

const BACK = "/entrenamiento";

/**
 * De qué se pregunta al abrir el chat desde «Preguntar»: un ejercicio de la
 * rutina o la rutina entera. Trae las preguntas sugeridas ya redactadas.
 */
export type ChatFocus = {
  /** «Press de banca · Día 1» o el nombre de la rutina. */
  title: string;
  /** El texto que se manda (con el contexto) y el que se ve en el botón. */
  questions: { label: string; message: string }[];
};
const n1 = (x: number) =>
  x.toLocaleString("es-ES", { maximumFractionDigits: 1 });

/**
 * Chat de la rutina (especificación §8): anclado a la rutina activa, con el
 * mismo flujo que el chat de la dieta. La IA conversa y propone; el código
 * aplica, valida (lista del método y límites duros) y muestra la tarjeta con
 * el antes y el después. Nada se aplica sin Confirmar.
 */
export function RoutineChat({
  initial,
  phone,
  autoRecalculate = false,
  focus = null,
  back = BACK,
}: {
  initial: RoutineChatState;
  phone: boolean;
  /** Llegó desde «Preguntar»: el contexto y las preguntas sugeridas. */
  focus?: ChatFocus | null;
  /** A dónde vuelve «atrás». */
  back?: string;
  /** Llegó desde el aviso «Hay una actualización del método»: arma la
   *  propuesta del motor de una vez (sigue esperando Confirmar). */
  autoRecalculate?: boolean;
}) {
  const [state, setState] = useState(initial);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const endRef = useRef<HTMLDivElement>(null);

  const run = (fn: () => Promise<RoutineChatState | { error: string }>) =>
    start(async () => {
      const r = await fn();
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      const prev = state;
      setState(r);
      const applied = Object.values(r.proposals).find(
        (p) =>
          p.status === "confirmada" &&
          prev.proposals[p.id]?.status === "abierta",
      );
      if (applied) {
        router.refresh();
        toast.success("Rutina actualizada", {
          duration: 10_000,
          action: {
            label: "Deshacer",
            onClick: () =>
              run(() =>
                undoRoutineProposal({
                  planId: r.planId,
                  proposalId: applied.id,
                }),
              ),
          },
        });
      }
    });

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [state.messages.length]);

  const asked = useRef(false);
  useEffect(() => {
    if (!autoRecalculate || asked.current) return;
    asked.current = true;
    // Sin una propuesta abierta del motor ya esperando.
    if (Object.values(initial.proposals).some((p) => p.status === "abierta"))
      return;
    run(() => recalculateRoutineChat({ planId: initial.planId }));
    // Una sola vez al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = (typed?: string) => {
    const message = (typed ?? text).trim();
    if (!message) return;
    if (typed === undefined) setText("");
    run(() => sendRoutineChat({ planId: state.planId, message }));
  };
  const [askedSuggestion, setAskedSuggestion] = useState(false);

  const lastFor = new Map<string, string>();
  for (const m of state.messages)
    if (m.proposalId) lastFor.set(m.proposalId, m.id);

  const body = (
    <div className="pc">
      <div
        className="pc-anchor"
        style={{ display: "flex", alignItems: "center", gap: 10 }}
      >
        <span style={{ flex: 1 }}>
          Hablando sobre: <strong>{state.planName}</strong>
          {state.version > 0 ? ` · v${state.version}` : ""}
        </span>
        {/* El motor arma la rutina de nuevo; queda como propuesta abajo. */}
        <button
          type="button"
          className="pc-btn"
          disabled={pending}
          onClick={() =>
            run(() => recalculateRoutineChat({ planId: state.planId }))
          }
        >
          Recalcular
        </button>
      </div>
      {focus && !askedSuggestion && (
        <div className="m-stack" style={{ gap: 10, margin: "4px 0 12px" }}>
          <p className="m-ask-focus">
            <span>
              Preguntas sobre <strong>{focus.title}</strong>
            </span>
          </p>
          <div
            className="m-ask-chips"
            role="group"
            aria-label="Preguntas sugeridas"
          >
            {focus.questions.map((q) => (
              <button
                key={q.label}
                type="button"
                className="m-ask-chip m-press"
                disabled={pending || !state.aiEnabled}
                onClick={() => {
                  setAskedSuggestion(true);
                  send(q.message);
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
          <p
            className="pc-empty"
            style={{ margin: 0, fontSize: 13, opacity: 0.75 }}
          >
            Si la respuesta propone un cambio, verás el antes y el después y
            solo se aplica cuando confirmes.
          </p>
        </div>
      )}
      {state.messages.length === 0 && !pending && !focus && (
        <div className="pc-empty">
          <p>
            Pregunta por qué tu rutina está armada así o pide un cambio: «cambia
            el press de banca por press con mancuernas», «quita un día», «sube
            las series de espalda», o toca «Recalcular» para que el motor del
            método la arme de nuevo con tus datos de hoy. Nada se aplica hasta
            que confirmes.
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
                <RoutineProposalCard
                  p={state.proposals[m.proposalId]!}
                  planName={state.planName}
                  pending={pending}
                  onConfirm={() =>
                    run(() =>
                      confirmRoutineProposal({
                        planId: state.planId,
                        proposalId: m.proposalId!,
                      }),
                    )
                  }
                  onDiscard={() =>
                    run(() =>
                      discardRoutineProposal({
                        planId: state.planId,
                        proposalId: m.proposalId!,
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
        aria-label="Mensaje para el chat de la rutina"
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
        title="Chat de la rutina"
        back={back}
        backLabel="Volver a la rutina"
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

function RoutineProposalCard({
  p,
  planName,
  pending,
  onConfirm,
  onDiscard,
}: {
  p: RoutineProposalView;
  planName: string;
  pending: boolean;
  onConfirm: () => void;
  onDiscard: () => void;
}) {
  const open = p.status === "abierta";
  const d = p.diff;
  const blocking = p.limits.filter((l) => l.blocking);
  const warnings = p.limits.filter((l) => !l.blocking);
  return (
    <div className="pc-card" data-level={p.level} data-status={p.status}>
      <p className="pc-card-head">
        {p.status === "confirmada"
          ? `Aplicado · v${p.versionBefore} → v${p.versionAfter}`
          : p.status === "descartada"
            ? "Propuesta descartada"
            : `Cambio propuesto · ${planName}`}
      </p>
      <ul className="pc-lines">
        {d.changedExercises.map((c, i) => (
          <li key={`c${i}`}>
            <span className="pc-meal">{c.dayName}</span> {c.exerciseName},{" "}
            {c.field.toLowerCase()}: {c.from} → {c.to}
          </li>
        ))}
        {d.addedExercises.map((c, i) => (
          <li key={`a${i}`}>
            <span className="pc-meal">{c.dayName}</span> + {c.exerciseName}
          </li>
        ))}
        {d.removedExercises.map((c, i) => (
          <li key={`r${i}`}>
            <span className="pc-meal">{c.dayName}</span> − {c.exerciseName}
          </li>
        ))}
        {d.addedDays.map((name) => (
          <li key={`ad${name}`}>+ {name}</li>
        ))}
        {d.removedDays.map((name) => (
          <li key={`rd${name}`}>− {name}</li>
        ))}
      </ul>
      {p.errors.length > 0 && <p className="pc-warn">{p.errors.join(" ")}</p>}
      <div>
        <table className="pc-table">
          <thead>
            <tr>
              <th scope="col">Series por semana</th>
              <th scope="col">Antes</th>
              <th scope="col">Después</th>
            </tr>
          </thead>
          <tbody>
            {p.daysBefore !== p.daysAfter && (
              <tr>
                <td>Días de pesas</td>
                <td>{p.daysBefore}</td>
                <td>{p.daysAfter}</td>
              </tr>
            )}
            {p.volume.map((v) => (
              <tr key={v.group}>
                <td style={{ textTransform: "capitalize" }}>{v.group}</td>
                <td>{n1(v.before)}</td>
                <td>{n1(v.after)}</td>
              </tr>
            ))}
            <tr>
              <td>Total</td>
              <td colSpan={2}>
                {d.setsDelta === 0
                  ? "Mismas series"
                  : `${d.setsDelta > 0 ? "+" : "−"}${Math.abs(d.setsDelta)} series`}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {open &&
        (p.failed.length === 0 && p.limits.length === 0 ? (
          <p className="pc-ok">✓ Cumple la lista de control del método.</p>
        ) : (
          <ul className="pc-fails">
            {[...blocking, ...warnings].map((l, i) => (
              <li key={`l${i}`}>
                {l.text} {l.alternative}
              </li>
            ))}
            {p.failed.map((c) => (
              <li key={c.id}>
                {c.label}: {c.detail}
              </li>
            ))}
          </ul>
        ))}
      {open && p.level === "fuera" && (
        <p className="pc-warn">
          Fuera del método: se puede aplicar, pero la rutina queda marcada.
        </p>
      )}
      {open && p.level === "guardarrail" && (
        <p className="pc-danger">
          Choca con un límite de seguridad del método: no se puede aplicar.
          Pídeme la alternativa más cercana que sí cumple.
        </p>
      )}
      {p.reason && <p className="pc-why">Por qué: {p.reason}</p>}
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
