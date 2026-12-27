import type { Metadata } from "next";
import { getRoutineMethodUpdate } from "@/features/training/routine-update";
import { MethodUpdateNotice } from "@/features/method/components/method-update-notice";
import { redirect } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  Dumbbell,
  Sparkles,
} from "lucide-react";
import { IconTabs } from "@/components/ui/icon-tabs";
import "@/features/training/components/training-workspace.css";
import "@/features/training/components/training-today.css";
import "@/features/nutrition/components/nutrition-workspace.css";
import "@/features/foods/components/food-library.css";
import "@/features/training/components/exercise-library.css";
import { EmptyState } from "@/components/shared/empty-state";
import { TrainingToday } from "@/features/training/components/training-today";
import { TrainingHistory } from "@/features/training/components/training-history";
import { Section } from "@/components/shared/section";
import { CreatePlanDialog } from "@/features/training/components/create-plan-dialog";
import { ImportRoutineDialog } from "@/features/training/components/import-routine-dialog";
import { getSavedNotes } from "@/features/method/notes-analysis";
import { loadQuestionnaireData } from "@/features/method/questionnaire-data";
import { GenerateRoutineDialog } from "@/features/training/components/generate-routine-dialog";
import { PlanCard } from "@/features/training/components/plan-card";
import { ExerciseLibrary } from "@/features/training/components/exercise-library";
import {
  COLECCIONES,
  grupoDe,
  type Coleccion,
} from "@/features/training/lib/library-groups";
import { BrandLogo } from "@/components/shared/brand-logo";
import {
  getExerciseLibrary,
  getTrainingLog,
  getTrainingOverview,
} from "@/features/training/queries";
import {
  createClient,
  getAppProfile,
  getAuthUser,
} from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";
import { todayInTimezone } from "@/lib/dates";
import { hasGeminiApiKey } from "@/lib/ai/google";
import { isPhone } from "@/lib/device";
import { TrainingMobile } from "@/mobile/screens/training/training-mobile";
import { TravelSection } from "@/features/training/components/travel-section";

// Generar una rutina con IA puede tardar 1–3 min (dos intentos de Gemini).
export const maxDuration = 300;

const t = messages.training;

export const metadata: Metadata = { title: t.title };

/* Cuatro pestañas, en la URL para que se puedan enlazar y para que «atrás»
   vuelva a la anterior. El historial va aparte porque es otra pregunta:
   «Hoy» es qué voy a hacer; «Historial», qué hice y con cuánto peso. La
   biblioteca es el catálogo entero, para explorar o aprender un ejercicio. */
const VISTAS = [
  { id: "hoy", label: "Entrenar", icon: Dumbbell },
  { id: "historial", label: "Historial", icon: CalendarDays },
  { id: "rutinas", label: "Rutinas", icon: ClipboardList },
  { id: "biblioteca", label: "Biblioteca", icon: BookOpen },
] as const;
type Vista = (typeof VISTAS)[number]["id"];

export default async function TrainingPage({
  searchParams,
}: {
  searchParams: Promise<{
    vista?: string;
    q?: string;
    grupo?: string;
    equipo?: string;
    coleccion?: string;
    pagina?: string;
    paso?: string;
    ejercicio?: string;
  }>;
}) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const pedida = params.vista;
  const vista: Vista = VISTAS.some((v) => v.id === pedida)
    ? (pedida as Vista)
    : "hoy";

  const grupo = grupoDe(params.grupo);
  const coleccion: Coleccion = COLECCIONES.some(
    (c) => c.id === params.coleccion,
  )
    ? (params.coleccion as Coleccion)
    : "todos";
  const biblioteca = {
    q: params.q?.trim().slice(0, 80) || undefined,
    grupo: grupo?.id,
    equipo: params.equipo || undefined,
    coleccion,
    pagina: Math.max(1, Number(params.pagina) || 1),
  };

  const profile = await getAppProfile(user.id);
  const timezone = profile?.timezone ?? "America/Costa_Rica";
  const today = todayInTimezone(timezone);

  // Telefono: su propia capa visual, con los mismos datos y acciones.
  if (await isPhone()) {
    return (
      <TrainingMobile
        userId={user.id}
        today={today}
        timezone={timezone}
        params={params}
      />
    );
  }

  const supabase = await createClient();
  const aiEnabled = hasGeminiApiKey();
  const [savedNotes, routineData] = await Promise.all([
    getSavedNotes(supabase, user.id),
    vista === "rutinas"
      ? loadQuestionnaireData(supabase, user.id)
      : Promise.resolve(null),
  ]);

  const routineUpdate =
    vista === "hoy" ? await getRoutineMethodUpdate(user.id) : null;
  const [overview, log, library] = await Promise.all([
    getTrainingOverview(user.id, { date: today, timezone }),
    vista === "historial" ? getTrainingLog(user.id) : Promise.resolve(null),
    vista === "biblioteca"
      ? getExerciseLibrary(user.id, {
          query: biblioteca.q,
          muscles: grupo?.catalogo,
          equipment: biblioteca.equipo,
          collection: coleccion,
          page: biblioteca.pagina,
        })
      : Promise.resolve(null),
  ]);

  // Proximo dia del plan activo: el siguiente al de la ultima sesion.
  const activeDays = overview.activePlan?.days ?? [];
  let nextDay = activeDays[0] ?? null;
  const lastDayId = overview.recentSessions[0]?.planDayId;
  if (lastDayId) {
    const lastIndex = activeDays.findIndex((day) => day.id === lastDayId);
    if (lastIndex >= 0) {
      nextDay = activeDays[(lastIndex + 1) % activeDays.length] ?? nextDay;
    }
  }

  return (
    <div className="training-workspace">
      <header className="training-header">
        <div className="training-brand">
          <BrandLogo variant="mark" height={38} />
          <div>
            <h1>Entrenamiento</h1>
            <p>Tu rutina. Tu ritmo. Tu progreso.</p>
          </div>
        </div>
      </header>
      <IconTabs
        label="Secciones de entrenamiento"
        scroll={false}
        items={VISTAS.map((v) => ({
          href:
            v.id === "hoy" ? "/entrenamiento" : `/entrenamiento?vista=${v.id}`,
          label: v.label,
          icon: v.icon,
          active: vista === v.id,
        }))}
      />

      {vista === "hoy" && routineUpdate && (
        <MethodUpdateNotice
          update={routineUpdate}
          href="/entrenamiento/chat?recalcular=1"
          phone={false}
        />
      )}

      {vista === "hoy" && (
        <TravelSection
          userId={user.id}
          today={today}
          timezone={timezone}
          position="arriba"
          wrap={(card) => (
            <section className="v11-card progress-checkin-card">{card}</section>
          )}
        />
      )}

      {vista === "hoy" && (
        <TrainingToday
          overview={overview}
          initialDayId={nextDay?.id}
          today={today}
        />
      )}

      {vista === "hoy" && (
        <TravelSection
          userId={user.id}
          today={today}
          timezone={timezone}
          position="abajo"
          wrap={(card) => (
            <section className="v11-card progress-checkin-card">{card}</section>
          )}
        />
      )}

      {vista === "historial" && log && (
        <TrainingHistory
          sessions={log}
          muscleSets7d={overview.muscleSets7d}
          timezone={timezone}
          today={today}
        />
      )}

      {vista === "biblioteca" && library && (
        <ExerciseLibrary params={biblioteca} {...library} />
      )}

      {vista === "rutinas" && (
        <Section
          variant="plain"
          title={t.plansSection}
          action={
            <span className="flex flex-wrap items-center gap-2">
              {routineData && (
                <GenerateRoutineDialog
                  aiEnabled={aiEnabled}
                  savedNotes={savedNotes.notes}
                  data={{
                    answers: routineData.answers,
                    inventories: routineData.inventories,
                    catalog: routineData.catalog,
                    hasDiet: routineData.hasDiet,
                  }}
                />
              )}
              <ImportRoutineDialog aiEnabled={aiEnabled} />
              <CreatePlanDialog />
            </span>
          }
        >
          {/* Dos grupos que siempre se ven, aunque uno esté vacío: así se
              sabe dónde va a quedar lo que se cree. */}
          <div className="training-routine-groups">
            {(
              [
                {
                  origin: "coach",
                  title: "Del coach",
                  empty:
                    "Importa el PDF o la foto de tu entrenador, o arma una rutina a mano.",
                },
                {
                  origin: "ia",
                  title: "Creadas por IA",
                  empty:
                    "Responde unas preguntas y la IA arma una rutina para ti. Puedes tenerla aunque entrenes con coach.",
                },
                // Las armadas a mano con la guía (teléfono): solo si hay.
                { origin: "manual", title: "Creadas por ti", empty: "" },
                // Modo viaje (VIAJE-01): aparte de las de IA, solo si hay.
                { origin: "viaje", title: "Modo viaje", empty: "" },
              ] as const
            ).map((group) => {
              const plans = overview.plans
                .filter((plan) => plan.origin === group.origin)
                .sort((a, b) => Number(b.active) - Number(a.active));
              if (
                (group.origin === "manual" || group.origin === "viaje") &&
                plans.length === 0
              )
                return null;
              return (
                <section
                  key={group.origin}
                  aria-labelledby={`rutinas-${group.origin}`}
                  className="training-routine-group"
                >
                  <h3 id={`rutinas-${group.origin}`}>
                    {group.title}
                    <span>{plans.length}</span>
                  </h3>
                  {plans.length > 0 ? (
                    /* Lista, no rejilla: las rutinas son una secuencia, y la
                       de dos columnas dejaba la activa compitiendo con una
                       vecina. */
                    <div className="training-routine-grid">
                      {plans.map((plan) => (
                        <PlanCard key={plan.id} plan={plan} />
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title={
                        group.origin === "ia"
                          ? "Aún no tienes rutinas de IA"
                          : t.noPlans
                      }
                      description={group.empty}
                      icon={group.origin === "ia" ? Sparkles : Dumbbell}
                    />
                  )}
                </section>
              );
            })}
          </div>
        </Section>
      )}
    </div>
  );
}
