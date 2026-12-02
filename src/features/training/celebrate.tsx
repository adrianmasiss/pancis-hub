"use client";

import { toast } from "sonner";

/**
 * Terminar un entrenamiento es el momento más emocional de la app y en la
 * computadora pasaba en silencio (la acción redirige). Este aviso sale al
 * pulsar «Finalizar»: si falla, se retira y se muestra el error. Sobrevive a
 * la redirección porque el Toaster vive en el layout raíz.
 */
export function celebrateWorkout(): string | number {
  return toast.success("Entrenamiento completado", {
    description: "Buen trabajo. Quedó en tu historial.",
    className: "pc-toast-celebrate",
    duration: 5000,
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          className="pc-toast-check"
          d="M5 12.5l4.2 4.2L19 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
        />
      </svg>
    ),
  });
}
