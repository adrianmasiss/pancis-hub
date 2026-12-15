"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import type { ProfileAnswers } from "@/features/method/lib/answers";
import type { EquipmentItem, Inventory } from "@/features/method/lib/equipment";
import {
  completeness,
  missingFor,
  type QuestionnaireKind,
} from "@/features/method/lib/questionnaire";
import { safetyStatus } from "@/features/method/lib/safety";
import { BackButton } from "@/mobile/ui/back-button";
import { QuestionFlow } from "./question-flow";

const SECTIONS: {
  kind: QuestionnaireKind;
  title: string;
  sub: string;
}[] = [
  {
    kind: "registro",
    title: "Datos personales y salud",
    sub: "Sexo, edad, estatura, peso, actividad, lo que no comes y seguridad",
  },
  {
    kind: "rutina",
    title: "Tu rutina",
    sub: "Objetivo, experiencia, días, tiempo, equipo, lesiones y prioridades",
  },
  {
    kind: "dieta",
    title: "Tu dieta",
    sub: "Objetivo, ritmo, comidas, horario, peso meta y gasto del ejercicio",
  },
  {
    kind: "extra",
    title: "Más sobre ti",
    sub: "Opcional: marcas, estilo, eventos, comidas típicas, medidas",
  },
];

/**
 * Perfil → «Tu perfil del método»: cada momento del cuestionario (§3.0) se
 * edita por separado, precargado, con su resumen. Las extra de la §6.4 son
 * opcionales y llenan la barra de «perfil completo». Editar no cambia
 * ningún plan: si el cálculo cambia, Perfil lo propone aparte.
 */
export function MethodProfileHub({
  answers,
  inventories,
  catalog,
  hasDiet,
  hasRoutine,
  phone,
}: {
  answers: ProfileAnswers;
  inventories: Inventory[];
  catalog: EquipmentItem[];
  hasDiet: boolean;
  hasRoutine: boolean;
  phone: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<QuestionnaireKind | null>(null);
  const ctx = { inventoryLocations: inventories.map((i) => i.location) };
  const profile = completeness(answers);
  const safety = safetyStatus(answers, answers.biologicalSex);

  if (open) {
    const flow = (
      <QuestionFlow
        kind={open}
        title={SECTIONS.find((s) => s.kind === open)!.title}
        submitLabel="Guardar"
        initial={answers}
        initialInventories={inventories}
        catalog={catalog}
        hasOther={
          open === "rutina" ? hasDiet : open === "dieta" ? hasRoutine : false
        }
        embedded={!phone}
        onExit={() => setOpen(null)}
        onSaved={() => {
          toast.success(
            hasDiet || hasRoutine
              ? "Guardado. Si cambia algo de tus planes, te lo proponemos con el antes y el después."
              : "Guardado.",
          );
          setOpen(null);
          router.refresh();
        }}
      />
    );
    return phone ? (
      <div className="m-screen" data-m-fullscreen="">
        {flow}
      </div>
    ) : (
      flow
    );
  }

  const list = (
    <div className="qf-step" style={{ maxWidth: "none" }}>
      <div className="qf-complete">
        <div className="qf-complete-head">
          <span>Perfil completo</span>
          <span className="qf-complete-pct">{profile.pct} %</span>
        </div>
        <div
          className="qf-bar"
          role="progressbar"
          aria-valuenow={profile.pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Perfil completo"
        >
          <div style={{ width: `${profile.pct}%` }} />
        </div>
        <small className="qf-hint">
          Lo opcional no hace falta para tus planes, pero cada dato los afina.
        </small>
      </div>

      {safety.needsClearance && (
        <p className="qf-note">
          {safety.cleared
            ? "Confirmaste que tienes aprobación médica para entrenar."
            : "Por lo que marcaste en «Tu salud», la rutina se crea cuando confirmes que tienes aprobación médica."}
        </p>
      )}

      <ul className="qf-summary">
        {SECTIONS.map((s) => {
          const missing =
            s.kind === "extra" ? 0 : missingFor(s.kind, answers, ctx).length;
          return (
            <li key={s.kind}>
              <button
                type="button"
                className="qf-summary-row"
                onClick={() => setOpen(s.kind)}
              >
                <span className="qf-summary-text">
                  <span
                    className="qf-summary-value"
                    style={{ fontWeight: 600 }}
                  >
                    {s.title}
                  </span>
                  <span
                    className="qf-summary-title"
                    style={{ fontWeight: 400 }}
                  >
                    {missing
                      ? `Faltan ${missing} ${missing === 1 ? "respuesta" : "respuestas"}`
                      : s.sub}
                  </span>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  if (phone)
    return (
      <div className="m-screen" data-m-fullscreen="">
        <div className="qf-flow">
          <header className="m-step-head">
            <BackButton fallback="/configuracion" label="Volver a Perfil" />
            <h1 className="m-form-title">Tu perfil del método</h1>
          </header>
          <div className="qf-body">{list}</div>
        </div>
      </div>
    );

  return (
    <div className="qf-flow" data-embedded="" style={{ height: "auto" }}>
      {list}
    </div>
  );
}
