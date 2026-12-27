import reglas from "@/features/method/reglas.json";

/**
 * Actividades de cardio con su gasto en MET, del Compendio de Actividades
 * Físicas 2024 (Herrmann y cols., J Sport Health Sci 2024;13(1):6-12; PMID
 * 38242596; pacompendium.com). Un MET es el gasto en reposo: 1 kcal por kg y
 * por hora. Código, MET y descripción viven en reglas.json
 * (`valores.cardio_registro`); aquí sólo están los nombres en la app. Donde
 * el Compendio no distingue intensidades, la actividad sólo ofrece las que
 * tiene.
 *
 * Las kcal son brutas (incluyen lo que se gasta en reposo), como las da el
 * Compendio y la mayoría de relojes. Es una estimación: el gasto real varía
 * con la técnica, la condición física y la persona. Cada sesión guarda su
 * MET, su peso y sus kcal al registrarse: cambiar estos valores no toca el
 * historial.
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

/** Un nivel tal como está en reglas.json. */
export type Nivel = {
  codigo: string;
  met: number;
  /** Descripción del Compendio, en inglés, tal cual. */
  descripcion: string;
  /** Lo que ve la persona: velocidad, vatios, pendiente… */
  detalle: string;
  verificado: string;
};

export type Actividad = {
  id: string;
  label: string;
  niveles: Partial<Record<Intensidad, Nivel>>;
};

const CATALOGO = reglas.valores.cardio_registro as Record<
  string,
  Partial<Record<Intensidad, Nivel>>
>;

/**
 * Nombre en la app y orden de la lista. El id es el que se guarda en
 * `cardio_sessions.activity`: no se cambia aunque cambie el nombre
 * («caminadora_inclinada» ahora se llama «Caminata en subida»).
 */
const NOMBRES: [id: string, label: string][] = [
  ["caminar", "Caminar"],
  ["caminadora_inclinada", "Caminata en subida"],
  ["correr", "Correr"],
  ["bici_estatica", "Bici estática"],
  ["bici", "Bici en la calle"],
  ["eliptica", "Elíptica"],
  ["remo", "Remo (máquina)"],
  ["escaladora", "Escaladora"],
  ["natacion", "Natación"],
  ["cuerda", "Saltar cuerda"],
  ["futbol", "Fútbol"],
  ["baloncesto", "Baloncesto"],
];

export const ACTIVIDADES: Actividad[] = NOMBRES.map(([id, label]) => {
  const niveles = CATALOGO[id];
  if (!niveles) throw new Error(`${id} no está en reglas.json`);
  return { id, label, niveles };
});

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

/**
 * Lo que pide el método por semana: `cardio_meta_semanal` de reglas.json
 * (D-CARDIO-01; antes estaba escrito aquí).
 */
export const META_SEMANAL: { min: number; max: number } =
  reglas.valores.cardio_meta_semanal;

/** Sin peso registrado se estima con este, y se avisa. */
export const PESO_POR_DEFECTO = 70;
