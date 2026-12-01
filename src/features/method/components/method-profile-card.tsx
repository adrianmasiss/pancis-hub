import Link from "next/link";
import { Section } from "@/components/shared/section";
import { Button } from "@/components/ui/button";

/** Entrada al cuestionario del método en Configuración (computadora). */
export function MethodProfileCard({ missing }: { missing: number }) {
  return (
    <Section
      title="Tu perfil del método"
      description="Fase, horas de sueño, estrés, pasos, equipo, lesiones, cocina y presupuesto: con esto la app personaliza tu dieta y tu rutina."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {missing > 0
            ? `Faltan ${missing} respuestas obligatorias.`
            : "Completo."}
        </p>
        <Button asChild variant={missing > 0 ? "default" : "outline"}>
          <Link href="/configuracion/metodo">
            {missing > 0 ? "Completar" : "Revisar respuestas"}
          </Link>
        </Button>
      </div>
    </Section>
  );
}
