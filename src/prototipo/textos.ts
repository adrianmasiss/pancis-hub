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
