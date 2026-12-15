import { redirect } from "next/navigation";
import { V11CopilotHero } from "@/features/dashboard/components/v11-copilot-hero";
import { V11IntakeCard } from "@/features/dashboard/components/v11-intake-card";
import { NutritionPlanCta } from "@/features/dashboard/components/nutrition-plan-cta";
import {
  V11MacrosCard,
  type MacroItem,
} from "@/features/dashboard/components/v11-macros-card";
import {
  V11ActivityCard,
  V11SleepCard,
} from "@/features/dashboard/components/v11-activity-and-sleep";
import { ViewHeader } from "@/components/shared/view-header";
import { getDashboardData } from "@/features/dashboard/queries";
import { getAppProfile, getAuthUser } from "@/lib/supabase/server";
import { isPhone } from "@/lib/device";
import { ProactiveCard } from "@/features/method/components/proactive-card";
import { getProactiveMessage } from "@/features/method/proactive-actions";
import { HomeMobile } from "@/mobile/screens/home/home-mobile";
import { DayAdjustmentCard } from "@/features/method/components/day-adjustment-card";
import { CoachCards } from "@/features/method/components/coach-cards";
import { getCoachCards } from "@/features/method/coach-cards";

/**
 * Hoy, segun el lienzo "Pancis Hub v11".
 *
 * ATENCION — cifras de maqueta. Las tarjetas de Sueno,
 * Actividad y Adherencia todavia
 * llevan los numeros del lienzo dentro del propio componente: no hay consulta
 * que las alimente. Estan asi a proposito mientras se cierra el aspecto, y el
 * usuario lo sabe. Antes de que esto salga de desarrollo hay que cablearlas o
 * ponerlas en estado vacio: un peso real al lado de una masa muscular
 * inventada es un dato falso, no un relleno.
 *
 * Ingesta y Macros SI leen `getDashboardData`. Cuando no hay objetivos
 * calculados caen a las cifras del lienzo para que la pantalla no se lea
 * vacia; ese salvavidas es lo primero que se quita al cablear el resto.
 */
const MAQUETA = {
  calories: 2480,
  consumed: 2070,
  proteinG: 189,
  proteinTarget: 165,
  carbsG: 235,
  carbsTarget: 260,
  fatG: 78,
  fatTarget: 78,
  fiberG: 32,
  fiberTarget: 34,
} as const;

export default async function DashboardPage() {
  const user = await getAuthUser();

  if (!user) redirect("/login");

  // Telefono: su propia version de Hoy, con las consultas de cada modulo.
  if (await isPhone()) {
    const profile = await getAppProfile(user.id);
    return (
      <HomeMobile userId={user.id} displayName={profile?.display_name ?? ""} />
    );
  }

  const [data, proactive, coach] = await Promise.all([
    getDashboardData(user.id),
    getProactiveMessage(user.id),
    getCoachCards(user.id).catch(() => null),
  ]);

  const dateFormatted = new Date()
    .toLocaleDateString("es-419", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
    // El lienzo escribe "JUEVES 28 DE AGOSTO", sin coma tras el dia.
    .replace(",", "")
    .toUpperCase();

  const target = Math.round(data?.targets?.calories ?? MAQUETA.calories);
  const consumed = Math.round(data?.consumed?.calories ?? MAQUETA.consumed);
  const remaining = Math.max(0, target - consumed);
  const pct =
    target > 0 ? Math.min(100, Math.round((consumed / target) * 100)) : 0;

  const macros: MacroItem[] = [
    {
      key: "protein",
      label: "Proteína",
      consumed: Math.round(data?.consumed?.proteinG ?? MAQUETA.proteinG),
      target: Math.round(data?.targets?.proteinG ?? MAQUETA.proteinTarget),
    },
    {
      key: "carbs",
      label: "Carbohidrato",
      consumed: Math.round(data?.consumed?.carbohydrateG ?? MAQUETA.carbsG),
      target: Math.round(data?.targets?.carbohydrateG ?? MAQUETA.carbsTarget),
    },
    {
      key: "fat",
      label: "Grasa",
      consumed: Math.round(data?.consumed?.fatG ?? MAQUETA.fatG),
      target: Math.round(data?.targets?.fatG ?? MAQUETA.fatTarget),
    },
    {
      key: "fiber",
      label: "Fibra",
      consumed: Math.round(data?.consumed?.fiberG ?? MAQUETA.fiberG),
      target: Math.round(data?.targets?.fiberG ?? MAQUETA.fiberTarget),
    },
  ];

  // Entrada escalonada en el mismo orden visual y de lectura.
  return (
    <div className="dashboard-view flex w-full flex-col gap-6">
      <ViewHeader title="Hoy" meta={dateFormatted} />
      {proactive && (
        <div className="max-w-2xl">
          <ProactiveCard message={proactive} />
        </div>
      )}
      {coach && (
        <div className="max-w-2xl">
          <CoachCards view={coach} />
        </div>
      )}
      {data?.targets && (
        <div className="max-w-2xl">
          <DayAdjustmentCard adjustment={data.dayAdjustment} />
        </div>
      )}

      <div className="dashboard-grid">
        <V11CopilotHero index={0} />
        <V11ActivityCard index={1} />
        {data?.targets ? (
          <>
            {/* Modo sin números (S6, §9.2): las cifras se ocultan y queda la
                fórmula de comida del método. */}
            <div data-numeros="" style={{ display: "contents" }}>
              <V11MacrosCard macros={macros} index={2} />
              <V11IntakeCard
                consumed={consumed}
                target={target}
                remaining={remaining}
                pct={pct}
                index={3}
              />
            </div>
            <section
              className="surface-card p-5"
              data-solo-sin-numeros=""
              aria-label="Tus hábitos de hoy"
            >
              <p className="label-micro">Tus hábitos de hoy</p>
              <p className="mt-2 text-[15px] leading-[1.6]">
                En cada comida: una palma de proteína, un puño de carbohidrato,
                medio plato de verduras y un pulgar de grasa. Come despacio y
                para cuando estés satisfecho.
              </p>
            </section>
          </>
        ) : (
          // Sin metas todavía: se crean con el cuestionario de dieta.
          <NutritionPlanCta index={2} />
        )}
        <V11SleepCard index={4} />
      </div>
    </div>
  );
}
