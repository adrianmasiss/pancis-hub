/**
 * Actividades de cardio con su gasto en MET, del Compendium of Physical
 * Activities (Ainsworth et al., 2011; pacompendium.com). Un MET es el gasto
 * en reposo: 1 kcal por kg y por hora. Cada intensidad cita el código del
 * Compendium del que sale; donde el Compendium no distingue intensidades,
 * la actividad sólo ofrece las que tiene.
 *
 * Las kcal son brutas (incluyen lo que se gasta en reposo), como las da el
 * Compendium y la mayoría de relojes. Es una estimación: el gasto real varía
 * con la técnica, la condición física y la persona.
 */

export const INTENSIDADES = ["suave", "moderada", "fuerte"] as const;
export type Intensidad = (typeof INTENSIDADES)[number];

/** Prueba del habla: la forma simple de saber a qué intensidad vas. */
export const INTENSIDAD: Record<Intensidad, { label: string; hint: string }> = {
  suave: {
    label: "Suave",
    hint: "Zona 2: puedes hablar en frases cortas",
  },
  moderada: {
    label: "Moderada",
    hint: "Respiras fuerte; hablas con esfuerzo",
  },
  fuerte: { label: "Fuerte", hint: "Casi no puedes hablar" },
};

type Nivel = { met: number; codigo: string; detalle: string };

export type Actividad = {
  id: string;
  label: string;
  niveles: Partial<Record<Intensidad, Nivel>>;
};

export const ACTIVIDADES: Actividad[] = [
  {
    id: "caminar",
    label: "Caminar",
    niveles: {
      suave: { met: 3.5, codigo: "17170", detalle: "4,8 km/h, plano" },
      moderada: { met: 4.3, codigo: "17190", detalle: "5,6 km/h, plano" },
      fuerte: { met: 5.0, codigo: "17200", detalle: "6,4 km/h, plano" },
    },
  },
  {
    id: "caminadora_inclinada",
    label: "Caminadora inclinada",
    niveles: {
      suave: { met: 5.3, codigo: "17210", detalle: "4,7–5,6 km/h, 1–5 %" },
      moderada: { met: 8.0, codigo: "17211", detalle: "4,7–5,6 km/h, 6–15 %" },
    },
  },
  {
    id: "correr",
    label: "Correr",
    niveles: {
      suave: { met: 7.0, codigo: "12020", detalle: "Trote" },
      moderada: { met: 8.3, codigo: "12030", detalle: "8 km/h" },
      fuerte: { met: 9.8, codigo: "12050", detalle: "9,7 km/h" },
    },
  },
  {
    id: "bici_estatica",
    label: "Bici estática",
    niveles: {
      suave: { met: 4.8, codigo: "02013", detalle: "51–89 W" },
      moderada: { met: 6.8, codigo: "02014", detalle: "90–100 W" },
      fuerte: { met: 8.8, codigo: "02015", detalle: "101–160 W" },
    },
  },
  {
    id: "bici",
    label: "Bici en la calle",
    niveles: {
      suave: { met: 6.8, codigo: "01020", detalle: "16–19 km/h" },
      moderada: { met: 8.0, codigo: "01030", detalle: "19–22 km/h" },
      fuerte: { met: 10.0, codigo: "01040", detalle: "22–26 km/h" },
    },
  },
  {
    id: "eliptica",
    label: "Elíptica",
    niveles: {
      moderada: { met: 5.0, codigo: "02048", detalle: "Esfuerzo moderado" },
    },
  },
  {
    id: "remo",
    label: "Remo (máquina)",
    niveles: {
      suave: { met: 4.8, codigo: "02070", detalle: "Esfuerzo moderado" },
      moderada: { met: 7.0, codigo: "02072", detalle: "100 W" },
      fuerte: { met: 8.5, codigo: "02073", detalle: "150 W" },
    },
  },
  {
    id: "escaladora",
    label: "Escaladora",
    niveles: {
      moderada: { met: 9.0, codigo: "02065", detalle: "General" },
    },
  },
  {
    id: "natacion",
    label: "Natación",
    niveles: {
      suave: { met: 5.8, codigo: "18310", detalle: "Libre, suave" },
      moderada: { met: 8.3, codigo: "18300", detalle: "Crol, ritmo medio" },
      fuerte: { met: 9.8, codigo: "18290", detalle: "Libre, rápido" },
    },
  },
  {
    id: "cuerda",
    label: "Saltar cuerda",
    niveles: {
      suave: { met: 8.8, codigo: "15551", detalle: "< 100 saltos/min" },
      moderada: { met: 11.8, codigo: "15552", detalle: "100–120 saltos/min" },
      fuerte: { met: 12.3, codigo: "15550", detalle: "120–160 saltos/min" },
    },
  },
  {
    id: "futbol",
    label: "Fútbol",
    niveles: {
      moderada: { met: 7.0, codigo: "15610", detalle: "Recreativo" },
      fuerte: { met: 10.0, codigo: "15605", detalle: "Competitivo" },
    },
  },
  {
    id: "baloncesto",
    label: "Baloncesto",
    niveles: {
      moderada: { met: 6.0, codigo: "15040", detalle: "General" },
      fuerte: { met: 8.0, codigo: "15055", detalle: "Partido" },
    },
  },
];

export const actividad = (id: string) => ACTIVIDADES.find((a) => a.id === id);

/** La intensidad pedida si la actividad la tiene; si no, la más cercana. */
export function nivelDe(a: Actividad, i: Intensidad): [Intensidad, Nivel] {
  const orden: Record<Intensidad, Intensidad[]> = {
    suave: ["suave", "moderada", "fuerte"],
    moderada: ["moderada", "suave", "fuerte"],
    fuerte: ["fuerte", "moderada", "suave"],
  };
  for (const k of orden[i]) {
    const n = a.niveles[k];
    if (n) return [k, n];
  }
  throw new Error(`${a.id} sin niveles`);
}

/** kcal = MET × kg × horas. */
export function kcalDe(met: number, weightKg: number, minutes: number) {
  return Math.round(met * weightKg * (minutes / 60));
}

/**
 * ¿Qué quema más? Todas las actividades a la misma intensidad y el mismo
 * tiempo, de mayor a menor gasto, para el peso de la persona.
 */
export function rankingDeGasto(
  weightKg: number,
  {
    intensidad = "moderada",
    minutes = 30,
  }: {
    intensidad?: Intensidad;
    minutes?: number;
  } = {},
) {
  return ACTIVIDADES.map((a) => {
    const [usada, n] = nivelDe(a, intensidad);
    return {
      id: a.id,
      label: a.label,
      intensidad: usada,
      met: n.met,
      kcal: kcalDe(n.met, weightKg, minutes),
    };
  }).sort((x, y) => y.kcal - x.kcal || x.label.localeCompare(y.label, "es"));
}

/** Lo que pide el método por semana. */
export const META_SEMANAL = { min: 2, max: 3 } as const;

/** Sin peso registrado se estima con este, y se avisa. */
export const PESO_POR_DEFECTO = 70;
