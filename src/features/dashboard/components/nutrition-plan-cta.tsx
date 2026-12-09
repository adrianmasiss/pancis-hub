import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { V11Card, V11CardHead } from "@/components/shared/v11-card";

/**
 * Hoy sin metas de nutrición (paso 3): las metas se crean al confirmar el
 * cuestionario de dieta, así que en vez de cifras vacías o de maqueta se
 * invita a crearlo.
 */
export function NutritionPlanCta({ index = 0 }: { index?: number }) {
  return (
    <V11Card index={index} className="nutrition-cta v11-padded">
      <V11CardHead title="Nutrición" />
      <div className="nutrition-cta-body">
        <p className="nutrition-cta-title">Crea tu plan de nutrición</p>
        <p className="nutrition-cta-sub">
          Unas preguntas sobre tu objetivo, tus comidas y tu horario, y la app
          calcula tus calorías y macros con el método.
        </p>
        <Link href="/nutricion/generar" className="nutrition-cta-go">
          Empezar
          <ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      </div>
    </V11Card>
  );
}
