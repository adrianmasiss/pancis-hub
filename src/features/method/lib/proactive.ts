/**
 * Mensajes proactivos (Guía §14.5): el coach escribe primero en momentos
 * clave. Como máximo uno por día (el de más prioridad) y la persona los
 * puede apagar. Puro: recibe los datos y la fecha, decide el código.
 */
import type { MethodPhase } from "./targets";
import reglas from "../reglas.json";

const V = reglas.valores;
const A = V.avisos_proactivos;
const SLEEP_H = V.ajustes.sueno_alarma_h;
const span = (r: readonly number[]) =>
  `${r[0]!.toLocaleString("es-ES")}–${r[1]!.toLocaleString("es-ES")}`;
const dec = (n: number) => String(n).replace(".", ",");

export type ProactiveInput = {
  /** Fecha local de hoy (YYYY-MM-DD). */
  today: string;
  phase: MethodPhase;
  /** Días desde que empezó la fase (0 = hoy). */
  daysInPhase: number;
  stepsGoal: number;
  loadsDown2Weeks: boolean;
  /**
   * Horas de sueño que contestó en el cuestionario (pregunta 22). Solo
   * cuentan si no hay días registrados con sueño (D-P9-07).
   */
  answeredSleepHours?: number | null;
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
const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export function proactiveMessage(i: ProactiveInput): ProactiveMessage | null {
  const [, m, d] = i.today.split("-").map(Number) as [number, number, number];
  const weekday = new Date(`${i.today}T12:00:00Z`).getUTCDay();
  const past = i.recentDays.filter((x) => x.date < i.today);

  // Los días antes del diet break de diciembre (§6 del método).
  const [bm, bd] = V.diet_break_diciembre.inicio.split("-").map(Number) as [
    number,
    number,
  ];
  const [em, ed] = V.diet_break_diciembre.fin.split("-").map(Number) as [
    number,
    number,
  ];
  if (
    m === bm &&
    d >= bd - A.diet_break_dias_antes &&
    d < bd &&
    isDeficit(i.phase)
  )
    return {
      id: "diet-break",
      title: `Del ${bd} de ${MONTHS[bm - 1]} al ${ed} de ${MONTHS[em - 1]}, diet break`,
      text: "Las últimas dos semanas del año subes a mantenimiento: es más fácil cumplir en las fiestas y vuelves al déficit con más energía. Proteína y pasos siguen igual.",
      action: { label: "Ver mi check-in", href: "/progreso" },
    };

  // Primeros días de un plan nuevo: avisar del agua antes de que pase.
  if (i.daysInPhase <= A.plan_nuevo_dias)
    return {
      id: "plan-nuevo",
      title: "La primera semana la báscula te puede engañar",
      text: `Es normal subir ${dec(V.agua_glucogeno_inicio_kg[0]!)}–${dec(V.agua_glucogeno_inicio_kg[1]!)} kg de agua y glucógeno al empezar un plan (más carbohidratos y entreno). No es grasa: mira el promedio a partir de la segunda semana.`,
    };

  if (i.loadsDown2Weeks)
    return {
      id: "cargas",
      title: "Tus cargas bajaron dos semanas seguidas",
      text: `Antes de tocar la rutina revisa tres cosas: si duermes ${SLEEP_H} h o más, si estás comiendo todos los carbohidratos del plan y si sumaste cardio de más.`,
      action: { label: "Ver mi rutina", href: "/entrenamiento" },
    };

  const sleepTip = `Dormir poco sube el hambre y baja la fuerza; en déficit, se pierde más músculo. Una acción para hoy: deja la pantalla ${A.acostarse_antes_min} minutos antes y acuéstate a la misma hora.`;
  const sleeps = past
    .slice(0, A.sueno_dias_ventana)
    .filter((x) => x.sleepHours !== null);
  if (
    sleeps.length >= A.sueno_dias_bajo &&
    sleeps.filter((x) => x.sleepHours! < SLEEP_H).length >= A.sueno_dias_bajo
  )
    return {
      id: "sueno",
      title: `Varios días durmiendo menos de ${SLEEP_H} h`,
      text: sleepTip,
    };
  // D-P9-07: sin ningún día con sueño registrado, lo que contestó.
  const anySleepLogged = i.recentDays.some((x) => x.sleepHours !== null);
  if (
    !anySleepLogged &&
    i.answeredSleepHours != null &&
    i.answeredSleepHours < SLEEP_H
  )
    return {
      id: "sueno",
      title: `Dijiste que duermes unas ${dec(i.answeredSleepHours)} h`,
      text: `${sleepTip} Si anotas tus horas en el check-in, este aviso sigue tus días reales.`,
      action: { label: "Anotar mi sueño", href: "/progreso" },
    };

  const steps = past.slice(0, A.pasos_dias_bajo);
  if (
    steps.length === A.pasos_dias_bajo &&
    steps.every((x) => x.steps !== null && x.steps < i.stepsGoal)
  )
    return {
      id: "pasos",
      title: `${A.pasos_dias_bajo} días bajo tu meta de pasos`,
      text: `Tu meta es ${i.stepsGoal.toLocaleString("es-ES")}. Una idea concreta: ${span(A.caminata_cena_min)} minutos de caminata después de cenar son unos ${span(A.caminata_cena_pasos)} pasos.`,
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
