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
import { useConfirm } from "@/components/shared/confirm-dialog";
import {
  saveEquipment,
  setNoNumbersMode,
} from "@/features/method/questionnaire-actions";
import { EquipmentArt } from "@/features/method/equipment-art/equipment-art";
import { inventorySummary } from "./inventory-editor";
import { QuestionFlow } from "./question-flow";

/** El acceso directo a «Dónde y con qué», aparte del cuestionario. */
type Open = QuestionnaireKind | "equipo";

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
  initialOpen = null,
}: {
  answers: ProfileAnswers;
  inventories: Inventory[];
  catalog: EquipmentItem[];
  hasDiet: boolean;
  hasRoutine: boolean;
  phone: boolean;
  /** Abrir directo una sección (`?seccion=equipo` desde Perfil). */
  initialOpen?: Open | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<Open | null>(initialOpen);
  const ctx = { inventoryLocations: inventories.map((i) => i.location) };
  const profile = completeness(answers);
  const safety = safetyStatus(answers, answers.biologicalSex);
  const confirm = useConfirm();
  const [savingNumbers, setSavingNumbers] = useState(false);

  // S6: apagar el modo sin números pide una confirmación suave; encenderlo,
  // no.
  const toggleNumbers = async () => {
    const turnOff = safety.noNumbers;
    if (
      turnOff &&
      !(await confirm({
        title: "¿Ver los números?",
        description:
          "Vas a ver calorías, gramos y peso. Si en algún momento te pesan, vuelve a encender el modo sin números desde aquí. Tu plan no cambia.",
        confirmLabel: "Ver los números",
        cancelLabel: "Seguir sin números",
      }))
    )
      return;
    setSavingNumbers(true);
    const r = await setNoNumbersMode(!turnOff);
    setSavingNumbers(false);
    if ("error" in r) {
      toast.error(r.error);
      return;
    }
    toast.success(
      turnOff ? "Ahora ves los números." : "Modo sin números encendido.",
    );
    router.refresh();
  };

  if (open === "equipo") {
    const flow = (
      <QuestionFlow
        kind="rutina"
        title="Dónde y con qué"
        submitLabel="Guardar"
        initial={answers}
        initialInventories={inventories}
        catalog={catalog}
        embedded={!phone}
        only={{
          stepId: "equipo",
          save: (a, inv) =>
            saveEquipment({
              location: a.location,
              inventories: inv.map((i) => ({
                location: i.location,
                preset: i.preset,
                items: i.items,
                maxDumbbellKg: i.maxDumbbellKg ?? null,
                maxKettlebellKg: i.maxKettlebellKg ?? null,
                dumbbellsAdjustable: i.dumbbellsAdjustable ?? null,
              })),
            }),
        }}
        onExit={() => setOpen(null)}
        onSaved={() => {
          toast.success(
            hasRoutine
              ? "Guardado. Tu rutina no cambia; si quieres que use este equipo, pídele una nueva o edítala."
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

      {safety.renalProteinMissing && (
        <p className="qf-note">
          Falta la proteína que te indicó tu médico o nutricionista (en «Datos
          personales y salud»). Mientras tanto usamos el tope prudente.
        </p>
      )}

      {answers.safety?.s6 && (
        <div
          className="qf-note"
          style={{ display: "flex", gap: 12, alignItems: "center" }}
        >
          <span style={{ flex: 1 }}>
            <strong>Modo sin números:</strong>{" "}
            {safety.noNumbers
              ? "encendido. Te guiamos con porciones caseras y hábitos."
              : "apagado. Ves calorías, gramos y peso."}
          </span>
          <button
            type="button"
            className="v11-button"
            disabled={savingNumbers}
            onClick={toggleNumbers}
          >
            {safety.noNumbers ? "Ver números" : "Encender"}
          </button>
        </div>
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

      {/* Acceso directo: el equipo se cambia sin recorrer todo el
          cuestionario de la rutina. */}
      <ul className="qf-summary">
        <li>
          <button
            type="button"
            className="qf-summary-row qf-eq-row"
            onClick={() => setOpen("equipo")}
          >
            <span className="qf-eq-art" aria-hidden="true">
              <EquipmentArt id="mancuernas" size={34} decorative />
            </span>
            <span className="qf-summary-text">
              <span className="qf-summary-value" style={{ fontWeight: 600 }}>
                Dónde y con qué
              </span>
              <span className="qf-summary-title" style={{ fontWeight: 400 }}>
                {answers.location && inventories.length > 0
                  ? inventorySummary(answers.location, inventories)
                  : "Falta: dónde entrenas y con qué equipo"}
              </span>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </li>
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
