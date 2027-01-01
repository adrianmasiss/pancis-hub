import type { SeccionId } from "./estado";

/** «¿Cómo funciona?» de cada sección: qué es, qué haces aquí y qué sigue. */
export const COMO_FUNCIONA: Record<
  SeccionId,
  { titulo: string; puntos: string[] }
> = {
  hoy: {
    titulo: "Cómo funciona Hoy",
    puntos: [
      "Aquí ves lo que toca hoy: tu entreno, tu siguiente comida y cómo va tu peso.",
      "Empieza el entreno con el botón grande. Marca cada comida con «✓ Ya comí»; si te equivocas, toca «Deshacer».",
      "¿Hoy fue distinto (deporte extra, alcohol, viaje)? «Cambiar hoy» ajusta solo este día y te muestra el antes y el después.",
    ],
  },
  entrenar: {
    titulo: "Cómo funciona Entrenar",
    puntos: [
      "Hoy te dice qué día de tu rutina toca. Toca «Empezar entrenamiento» y registra cada serie con peso, repeticiones y RIR (las que te sobraban).",
      "En Rutinas abres cada rutina, eliges la activa o creas otra con el «+»: con IA, a mano, importada de tu coach o un modo viaje. Ahí también está la biblioteca de ejercicios.",
      "En Historial ves cada sesión que hiciste.",
    ],
  },
  nutricion: {
    titulo: "Cómo funciona Nutrición",
    puntos: [
      "Hoy muestra lo que te queda y tus comidas del plan en orden. Marca cada una al comerla; tócala para ver sus alimentos y macros.",
      "Mi plan junta todo tu plan: comidas, horarios, versiones, PDF y el chat para pedir cambios.",
      "Explorar tiene la biblioteca de alimentos, comparar, comer fuera, recetas y tu despensa.",
    ],
  },
  progreso: {
    titulo: "Cómo funciona Progreso",
    puntos: [
      "La tendencia usa el promedio de tus pesos, no el de un solo día: así el agua o la sal no te confunden.",
      "Registra tu peso en ayunas casi todos los días. Con eso, el check-in de la semana decide si tu plan se ajusta.",
      "En Escaneos y Fotos guardas tus mediciones e imágenes; las fotos solo las ves tú.",
    ],
  },
  tu: {
    titulo: "Cómo funciona Tú",
    puntos: [
      "Tus datos, tu objetivo y tus planes en un solo lugar.",
      "Aprender explica el porqué del método y de dónde sale cada cifra.",
      "Ajustes y Cuenta: apariencia, notificaciones, seguridad y tus datos.",
    ],
  },
};

/** Pista de la primera vez en cada sección: una frase, junto a lo que señala. */
export const PISTAS: Record<SeccionId, string> = {
  hoy: "Empieza por aquí: tu entreno de hoy en un toque.",
  entrenar: "Toca un día de la semana para ver qué entrenaste o qué toca.",
  nutricion:
    "Marca cada comida con el círculo al comerla. Tócala para ver sus alimentos y macros.",
  progreso: "Registra tu peso aquí; la tendencia se arma sola.",
  tu: "Tus planes viven aquí: la rutina y el plan de comidas.",
};

/** Sugerencias del copiloto según la pantalla (3–4). */
export const SUGERENCIAS: Record<string, string[]> = {
  hoy: [
    "¿Qué como ahora? Me quedan 1.567 kcal",
    "Dormí mal, ¿bajo la intensidad hoy?",
    "¿Por qué mi siguiente comida es pinto con huevo?",
  ],
  entrenar: [
    "¿Por qué hoy toca el Día A?",
    "No tengo polea, ¿con qué cambio el press?",
    "¿Cuánto descanso entre series?",
    "¿Qué es el RIR?",
  ],
  sesion: [
    "¿Subo el peso en la siguiente serie?",
    "Me molesta el hombro en este ejercicio",
    "¿Cómo se hace bien este ejercicio?",
  ],
  nutricion: [
    "¿Qué como? Me quedan 1.567 kcal",
    "Cambia la cena por algo sin lácteos",
    "Voy a comer fuera, ¿qué pido?",
  ],
  progreso: [
    "¿Voy bien para mi objetivo?",
    "¿Por qué no bajó mi peso esta semana?",
    "Explícame mi último escaneo",
  ],
  tu: [
    "¿Cómo se calculó mi plan?",
    "Quiero cambiar mi objetivo",
    "¿De dónde salen las cifras del método?",
  ],
};

/**
 * Respuestas de ejemplo del copiloto. Solo usan los datos de ejemplo del
 * prototipo (plan, comidas, rutina); ninguna cifra nueva. La evidencia dice
 * la verdad: estas respuestas salen de tus datos, no de un estudio.
 */
export type RespuestaEjemplo = {
  accion: string;
  texto: string;
  datos: string[];
  propuesta?: { antes: string; despues: string; aplicado: string };
  ir?: { label: string; href: string };
};

export const RESPUESTAS: Record<string, RespuestaEjemplo> = {
  "¿Qué como ahora? Me quedan 1.567 kcal": {
    accion: "Toca tu merienda: yogur con banano, 225 kcal.",
    texto:
      "Es la siguiente comida de tu plan y te deja 1.342 kcal para el almuerzo, la merienda de la tarde y la cena. Si no tienes yogur, cámbialo solo por hoy desde la comida.",
    datos: ["Tu plan de hoy", "Lo que ya marcaste"],
    ir: { label: "Ver mi plan", href: "/prototipo/nutricion?vista=plan" },
  },
  "¿Qué como? Me quedan 1.567 kcal": {
    accion: "Toca tu merienda: yogur con banano, 225 kcal.",
    texto:
      "Es la siguiente comida de tu plan y te deja 1.342 kcal para el resto del día.",
    datos: ["Tu plan de hoy", "Lo que ya marcaste"],
  },
  "Dormí mal, ¿bajo la intensidad hoy?": {
    accion: "Sí: haz el Día A con una serie menos en cada ejercicio.",
    texto:
      "Mismos ejercicios y mismos pesos; solo baja el volumen de hoy. Mañana vuelves a tu rutina sin tocar nada.",
    datos: ["Tu rutina", "Tu sesión de hoy"],
    propuesta: {
      antes: "Día A · 10 series",
      despues: "Día A · 7 series",
      aplicado: "Día A con una serie menos, solo hoy",
    },
  },
  "¿Por qué mi siguiente comida es pinto con huevo?": {
    accion: "Porque es el desayuno de tu plan: 524 kcal.",
    texto:
      "Tu plan reparte la proteína en las 5 comidas del día; el huevo del desayuno es la de la mañana. Si hoy no te provoca, puedes cambiarlo solo por hoy.",
    datos: ["Tu plan de comidas"],
    ir: { label: "Ver mi plan", href: "/prototipo/nutricion?vista=plan" },
  },
  "Voy a comer fuera, ¿qué pido?": {
    accion: "En la soda, pide el casado con pollo.",
    texto:
      "Es el plato con más proteína del menú (~42 g, ~780 kcal estimadas). Pide más ensalada y medio arroz para acercarte a tu almuerzo del plan.",
    datos: ["Tu plan de hoy", "Menú de Comer fuera"],
    propuesta: {
      antes: "Arroz con pollo · 610 kcal",
      despues: "Casado con pollo · ~780 kcal",
      aplicado: "Almuerzo cambiado solo hoy",
    },
  },
};

export const RESPUESTA_GENERAL: RespuestaEjemplo = {
  accion: "Aquí va la respuesta del copiloto, con tus datos.",
  texto:
    "En el prototipo esta respuesta es de ejemplo. En la app responde con tu plan, tu entreno y tu progreso, dice de dónde sale cada cifra y, si propone un cambio, te muestra el antes y el después.",
  datos: ["Tus datos de hoy"],
};

/** Lo que el copiloto ve de ti en cada sección (diseño «Contexto»). */
export const CONTEXTO: Record<string, { label: string; valor: string }[]> = {
  hoy: [
    { label: "Por comer", valor: "1.567 kcal" },
    { label: "Entreno", valor: "Día A" },
    { label: "Peso", valor: "65,1 kg" },
  ],
  entrenar: [
    { label: "Rutina", valor: "Full body 3 días" },
    { label: "Hoy", valor: "Día A" },
  ],
  sesion: [
    { label: "Ejercicio", valor: "Press de banca en polea" },
    { label: "Sesión", valor: "Día A" },
  ],
  nutricion: [
    { label: "Por comer", valor: "1.567 kcal" },
    { label: "Siguiente", valor: "Merienda" },
  ],
  progreso: [
    { label: "Peso", valor: "65,1 kg" },
    { label: "4 semanas", valor: "−4,5 kg" },
  ],
  tu: [
    { label: "Objetivo", valor: "Recomposición" },
    { label: "Método", valor: "AMS" },
  ],
};
