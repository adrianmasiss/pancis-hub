import type { Metadata } from "next";
import Link from "next/link";
import { ViewHeader } from "@/components/shared/view-header";
import { RoutineGenerationProgress } from "@/features/training/generation/routine-generation-progress";
import { isPhone } from "@/lib/device";
import { FormScreen } from "@/mobile/ui/form-screen";

export const metadata: Metadata = { title: "Armando tu rutina" };

const ROUTINES = "/entrenamiento?vista=rutinas";

/**
 * El avance de la rutina que se genera en segundo plano. El estado lo trae
 * el vigilante global (`RoutineJobWatcher`), así que esta página no consulta
 * nada: se puede abrir y cerrar sin afectar la generación.
 */
export default async function GeneratingPage() {
  if (await isPhone())
    return (
      <FormScreen title="Tu rutina" back={ROUTINES} backLabel="Entrenamiento">
        <RoutineGenerationProgress />
      </FormScreen>
    );
  return (
    <>
      <ViewHeader
        title="Rutina con IA"
        description="Se arma con tus respuestas y el Método AMS. Puedes seguir usando la app."
        actions={
          <Link href={ROUTINES} className="v11-button">
            Mis rutinas
          </Link>
        }
      />
      <div className="mx-auto w-full max-w-3xl px-2 py-6">
        <RoutineGenerationProgress />
      </div>
    </>
  );
}
