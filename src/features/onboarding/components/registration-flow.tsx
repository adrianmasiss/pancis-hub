"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { QuestionFlow } from "@/features/method/components/question-flow";
import type { ProfileAnswers } from "@/features/method/lib/answers";
import { safetyStatus } from "@/features/method/lib/safety";
import { signOut } from "@/features/auth/actions";

const PATHS = [
  {
    href: "/entrenamiento?vista=rutinas&paso=ia",
    title: "Crear mi rutina",
    sub: "Unas preguntas sobre tus días, tu equipo y tus prioridades",
  },
  {
    href: "/nutricion/generar",
    title: "Crear mi dieta",
    sub: "Tu objetivo, tus comidas y tu horario",
  },
  {
    href: "/entrenamiento?vista=rutinas&paso=importar",
    title: "Subir la rutina de mi coach",
    sub: "PDF o foto; la revisas antes de guardarla",
  },
  {
    href: "/nutricion/dieta",
    title: "Subir la dieta de mi nutricionista",
    sub: "PDF o foto; la revisas antes de guardarla",
  },
] as const;

/**
 * Registro de la cuenta (§11.1): datos personales de la tabla 3.0 y el
 * bloque de seguridad S1–S6, una sola vez. Después, la bienvenida con los
 * dos caminos («Crear mi rutina», «Crear mi dieta») o importar los planes.
 */
export function RegistrationFlow({ initial }: { initial: ProfileAnswers }) {
  const router = useRouter();
  return (
    <QuestionFlow
      kind="registro"
      title="Crea tu perfil"
      submitLabel="Confirmar"
      initial={initial}
      onExit={() => void signOut()}
      onSaved={() => router.replace("/onboarding/bienvenida")}
    />
  );
}

/**
 * Bienvenida después del registro (§11.1, paso 3): los dos caminos o
 * importar los planes del coach o del nutricionista.
 */
export function Welcome({ answers: done }: { answers: ProfileAnswers }) {
  const router = useRouter();
  const safety = safetyStatus(done, done.biologicalSex);
  return (
    <div className="qf-flow">
      <div className="qf-body">
        <div className="qf-step">
          <h2 className="qf-title">
            Listo{done.displayName ? `, ${done.displayName}` : ""}.
          </h2>
          <p className="qf-help">
            ¿Por dónde empezamos? Cada plan tiene un cuestionario corto que ya
            sabe lo que nos contaste.
          </p>
          {safety.anyYes && (
            <p className="qf-note">
              Por lo que marcaste en «Tu salud», tus planes serán prudentes y te
              sugerimos revisarlos con un profesional. Puedes cambiar esas
              respuestas cuando quieras en Perfil.
            </p>
          )}
          <div className="qf-options" style={{ marginTop: 12 }}>
            {PATHS.map((p) => (
              <Link key={p.href} href={p.href} className="qf-option">
                <span className="qf-option-text">
                  <span className="qf-option-title">{p.title}</span>
                  <span className="qf-option-sub">{p.sub}</span>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </div>
      <footer className="qf-foot">
        <button
          type="button"
          className="qf-btn"
          onClick={() => router.push("/")}
        >
          Ahora no, ir a Hoy
        </button>
      </footer>
    </div>
  );
}
