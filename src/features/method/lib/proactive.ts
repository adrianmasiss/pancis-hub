/**
 * Mensajes proactivos (Guía §14.5): el coach escribe primero en momentos
 * clave. Como máximo uno por día (el de más prioridad) y la persona los
 * puede apagar. Puro: recibe los datos y la fecha, decide el código.
 */
import type { MethodPhase } from "./targets";

export type ProactiveInput = {
  /** Fecha local de hoy (YYYY-MM-DD). */
  today: string;
  phase: MethodPhase;
  /** Días desde que empezó la fase (0 = hoy). */
  daysInPhase: number;
  stepsGoal: number;
  loadsDown2Weeks: boolean;
  /** Del más reciente al más viejo; puede no incluir hoy. */
  recentDays: {
    date: string;
    steps: number | null;
    sleepHours: number | null;
  }[];
};

export type ProactiveMessage = {
  id: string;
  title: string;
  text: string;
  action?: { label: string; href: string };
};

const isDeficit = (p: MethodPhase) => p.startsWith("deficit");

export function proactiveMessage(i: ProactiveInput): ProactiveMessage | null {
  const [, m, d] = i.today.split("-").map(Number) as [number, number, number];
  const weekday = new Date(`${i.today}T12:00:00Z`).getUTCDay();
  const past = i.recentDays.filter((x) => x.date < i.today);

  // 15–17 de diciembre: el diet break del 18 dic al 4 ene (§6 del método).
  if (m === 12 && d >= 15 && d <= 17 && isDeficit(i.phase))
    return {
      id: "diet-break",
      title: "Del 18 de diciembre al 4 de enero, diet break",
      text: "Las últimas dos semanas del año subes a mantenimiento: es más fácil cumplir en las fiestas y vuelves al déficit con más energía. Proteína y pasos siguen igual.",
      action: { label: "Ver mi check-in", href: "/progreso" },
    };

  // Primeros días de un plan nuevo: avisar del agua antes de que pase.
  if (i.daysInPhase <= 2)
    return {
      id: "plan-nuevo",
      title: "La primera semana la báscula te puede engañar",
      text: "Es normal subir 0,5–1,5 kg de agua y glucógeno al empezar un plan (más carbohidratos y entreno). No es grasa: mira el promedio a partir de la semana 2.",
    };

  if (i.loadsDown2Weeks)
    return {
      id: "cargas",
      title: "Tus cargas bajaron dos semanas seguidas",
      text: "Antes de tocar la rutina revisa tres cosas: si duermes 7 h o más, si estás comiendo todos los carbohidratos del plan y si sumaste cardio de más.",
      action: { label: "Ver mi rutina", href: "/entrenamiento" },
    };

  const sleeps = past.slice(0, 4).filter((x) => x.sleepHours !== null);
  if (sleeps.length >= 3 && sleeps.filter((x) => x.sleepHours! < 7).length >= 3)
    return {
      id: "sueno",
      title: "Varios días durmiendo menos de 7 h",
      text: "Dormir poco sube el hambre y baja la fuerza; en déficit, se pierde más músculo. Una acción para hoy: deja la pantalla 30 minutos antes y acuéstate a la misma hora.",
    };

  const steps = past.slice(0, 3);
  if (
    steps.length === 3 &&
    steps.every((x) => x.steps !== null && x.steps < i.stepsGoal)
  )
    return {
      id: "pasos",
      title: "Tres días bajo tu meta de pasos",
      text: `Tu meta es ${i.stepsGoal.toLocaleString("es-ES")}. Una idea concreta: 20–30 minutos de caminata después de cenar son unos 2500–3500 pasos.`,
      action: { label: "Anotar mis pasos", href: "/progreso" },
    };

  if (weekday === 0)
    return {
      id: "domingo",
      title: "Hoy toca check-in",
      text: "Mide tu cintura a la altura del ombligo y revisa el promedio de peso de la semana.",
      action: { label: "Ver mi check-in", href: "/progreso" },
    };

  return null;
}
