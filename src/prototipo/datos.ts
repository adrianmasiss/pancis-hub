/**
 * Datos de ejemplo del prototipo: los del usuario demo que se vio en la
 * auditoría (28 dic 2026). Son solo para mostrar; ninguna cifra sale de aquí
 * hacia la app ni se calcula con ellas.
 */
import type { WeekDay } from "@/mobile/screens/training/week-data";

const CDN =
  "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/images/";

export type EjemploEjercicio = {
  id: string;
  nombre: string;
  musculos: string[];
  primario: string;
  secundarios: string[];
  imagen: string;
  series: { kg: number; reps: number }[];
  rir: number;
  meta: string;
};

export const RUTINA = {
  nombre: "Full body 3 días",
  origen: "Del coach",
  dias: [
    { id: "d1", nombre: "Día A", enfasis: null as string | null },
    { id: "d2", nombre: "Día B", enfasis: "Énfasis en espalda" },
    { id: "d3", nombre: "Día C", enfasis: "Énfasis en pierna" },
  ],
};

export const EJERCICIOS: EjemploEjercicio[] = [
  {
    id: "e1",
    nombre: "Press de banca en polea",
    musculos: ["Pecho", "Tríceps"],
    primario: "pecho",
    secundarios: ["triceps", "deltoides-ant"],
    imagen: `${CDN}0151-7xI5MXA.jpg`,
    series: [
      { kg: 40, reps: 10 },
      { kg: 40, reps: 10 },
      { kg: 40, reps: 8 },
      { kg: 37.5, reps: 10 },
    ],
    rir: 2,
    meta: "Sube a 40 kg: la última vez hiciste 10 reps con 2 de reserva.",
  },
  {
    id: "e2",
    nombre: "Sentadilla con salto",
    musculos: ["Cuádriceps", "Glúteo"],
    primario: "cuadriceps",
    secundarios: ["gluteos", "gemelos"],
    imagen: `${CDN}0513-TDYiji6.jpg`,
    series: [
      { kg: 0, reps: 12 },
      { kg: 0, reps: 12 },
      { kg: 0, reps: 12 },
    ],
    rir: 2,
    meta: "Mantén 12 reps; si te sobran más de 3, agrega peso.",
  },
  {
    id: "e3",
    nombre: "Remo sentado en máquina",
    musculos: ["Espalda", "Bíceps"],
    primario: "espalda",
    secundarios: ["biceps"],
    imagen: `${CDN}0588-IGjKj1v.jpg`,
    series: [
      { kg: 35, reps: 12 },
      { kg: 35, reps: 12 },
      { kg: 35, reps: 10 },
    ],
    rir: 2,
    meta: "Igual que la última vez: 35 kg × 12.",
  },
];

export const SEMANA: WeekDay[] = [
  {
    date: "2026-12-28",
    letra: "L",
    nombre: "Lunes",
    today: true,
    state: "plan",
    detail: "Día 1 · Día A",
  },
  {
    date: "2026-12-29",
    letra: "K",
    nombre: "Martes",
    today: false,
    state: "rest",
    detail: null,
  },
  {
    date: "2026-12-30",
    letra: "M",
    nombre: "Miércoles",
    today: false,
    state: "plan",
    detail: "Día 2 · Día B",
  },
  {
    date: "2026-12-31",
    letra: "J",
    nombre: "Jueves",
    today: false,
    state: "rest",
    detail: null,
  },
  {
    date: "2027-01-01",
    letra: "V",
    nombre: "Viernes",
    today: false,
    state: "plan",
    detail: "Día 3 · Día C",
  },
  {
    date: "2027-01-02",
    letra: "S",
    nombre: "Sábado",
    today: false,
    state: "rest",
    detail: null,
  },
  {
    date: "2027-01-03",
    letra: "D",
    nombre: "Domingo",
    today: false,
    state: "rest",
    detail: null,
  },
] as WeekDay[];

export type EjemploComida = {
  id: string;
  hora: string;
  tipo: string;
  nombre: string;
  kcal: number;
  grupo: string;
  items: string[];
};

export const COMIDAS: EjemploComida[] = [
  {
    id: "c1",
    hora: "07:00",
    tipo: "Desayuno",
    nombre: "Pinto con huevo",
    kcal: 524,
    grupo: "mixto",
    items: [
      "Arroz con frijoles · 180 g",
      "Huevo · 2 unidades",
      "Natilla · 30 g",
    ],
  },
  {
    id: "c2",
    hora: "10:00",
    tipo: "Merienda",
    nombre: "Yogur con banano",
    kcal: 225,
    grupo: "lacteo",
    items: ["Yogur griego · 170 g", "Banano · 1 unidad"],
  },
  {
    id: "c3",
    hora: "13:00",
    tipo: "Almuerzo",
    nombre: "Arroz con pollo",
    kcal: 610,
    grupo: "proteina",
    items: ["Arroz con pollo · 300 g", "Ensalada verde · 100 g"],
  },
  {
    id: "c4",
    hora: "16:30",
    tipo: "Merienda",
    nombre: "Pan con atún",
    kcal: 287,
    grupo: "proteina",
    items: ["Pan integral · 2 rebanadas", "Atún en agua · 80 g"],
  },
  {
    id: "c5",
    hora: "19:30",
    tipo: "Cena",
    nombre: "Tortilla con queso y vegetales",
    kcal: 428,
    grupo: "verdura",
    items: [
      "Tortilla de maíz · 2",
      "Queso blanco · 40 g",
      "Vegetales salteados · 150 g",
    ],
  },
];

export const METAS = {
  kcal: 2091,
  proteina: 126,
  carbohidratos: 271,
  grasas: 56,
  fibra: 29,
  aguaMl: 2450,
};

/** Del más viejo al más nuevo: la línea de la tendencia. */
export const PESOS = [69.6, 69.1, 68.4, 67.9, 67.2, 66.5, 66.1, 65.6, 65.1];

export const PESO = {
  kg: 65.1,
  cambio: -4.5,
  lapso: "en 4 sem",
  desde: "18 jul",
  hasta: "20 ago",
};

export const ESCANEOS = [
  {
    id: "m1",
    fecha: "20 ago 2026",
    fuente: "InBody",
    detalle: "65,1 kg · 17,1 % grasa · 30,4 kg músculo",
  },
  {
    id: "m2",
    fecha: "14 ago 2026",
    fuente: "InBody",
    detalle: "66,5 kg · 17,5 % grasa · 30,8 kg músculo",
  },
  { id: "m3", fecha: "31 jul 2026", fuente: "A mano", detalle: "69,1 kg" },
];

export const HISTORIAL_ENTRENO = [
  {
    id: "s1",
    fecha: "Viernes 23 oct",
    dia: "Día C",
    detalle: "48 min · 14 series · 3.120 kg",
  },
  {
    id: "s2",
    fecha: "Miércoles 21 oct",
    dia: "Día B",
    detalle: "52 min · 15 series · 4.010 kg",
  },
  {
    id: "s3",
    fecha: "Lunes 19 oct",
    dia: "Día A",
    detalle: "41 min · 10 series · 2.640 kg",
  },
];

export const HISTORIAL_COMIDA = [
  { id: "h1", fecha: "Domingo 27 dic", detalle: "2.010 kcal · 5 de 5 comidas" },
  { id: "h2", fecha: "Sábado 26 dic", detalle: "2.240 kcal · 4 de 5 comidas" },
  { id: "h3", fecha: "Viernes 25 dic", detalle: "2.480 kcal · 3 de 5 comidas" },
];

export const RUTINAS = [
  {
    id: "r1",
    nombre: "Full body 3 días",
    grupo: "Del coach",
    detalle: "3 días · 10 ejercicios",
    activa: true,
  },
  {
    id: "r2",
    nombre: "Torso / pierna",
    grupo: "Con IA",
    detalle: "4 días · 18 ejercicios",
    activa: false,
  },
  {
    id: "r3",
    nombre: "Hotel sin equipo",
    grupo: "Modo viaje",
    detalle: "2 días · 8 ejercicios",
    activa: false,
  },
];

export const USUARIO = {
  nombre: "Demo",
  completo: "Demo Pancis",
  objetivo: "Recomposición corporal",
  desde: "desde agosto 2026",
  estatura: "165 cm",
  grasa: "17,1 %",
  correo: "demo@pancis.local",
};

/** La fecha de la maqueta, la misma de las capturas de la auditoría. */
export const HOY = { largo: "Lunes 28 de diciembre", corto: "Lunes 28 dic" };

/**
 * Biblioteca de ejemplo: ejercicios del catálogo de la app (nombre, músculos,
 * foto, técnica y resumen tal como están en exercise_catalog).
 */
export type EjemploFicha = {
  id: string;
  nombre: string;
  musculo: string;
  secundarios: string[];
  equipo: string;
  imagen: string;
  tecnica: string[];
  resumen: string;
};

export const BIBLIOTECA: EjemploFicha[] = [
  {
    id: "b1",
    nombre: "Press de banca con barra",
    musculo: "Pecho",
    secundarios: ["Tríceps", "Hombro anterior"],
    equipo: "Barra",
    imagen: `${CDN}0025-EIeI8Vf.jpg`,
    tecnica: [
      "Controla la bajada de la barra",
      "Mantén los codos pegados al cuerpo",
      "Bloquea los brazos al subir",
    ],
    resumen:
      "Trabaja sobre todo el pecho, con ayuda de los tríceps y el hombro anterior. Baja la barra al pecho controladamente y empuja hacia arriba bloqueando los brazos.",
  },
  {
    id: "b2",
    nombre: "Press inclinado alterno con mancuernas",
    musculo: "Pecho",
    secundarios: ["Hombros", "Tríceps"],
    equipo: "Mancuernas",
    imagen: `${CDN}3545-TVdivgY.jpg`,
    tecnica: [
      "Mantén la espalda apoyada contra el banco",
      "Alterna los brazos con fluidez",
      "Mantén las muñecas estables",
    ],
    resumen:
      "Trabaja sobre todo el pecho, con ayuda de los hombros y los tríceps. Empuja las mancuernas desde los hombros hasta la extensión total de los brazos, alternando el movimiento.",
  },
  {
    id: "b3",
    nombre: "Sentadilla con barra baja",
    musculo: "Cuádriceps",
    secundarios: ["Glúteos", "Isquiotibiales", "Gemelos"],
    equipo: "Barra",
    imagen: `${CDN}1435-bTpEUcm.jpg`,
    tecnica: [
      "Mantén el core activo",
      "Empuja con los talones",
      "Controla la bajada",
    ],
    resumen:
      "Trabaja sobre todo el cuádriceps, con ayuda de los glúteos y los isquiotibiales. Baja hasta el paralelo manteniendo la espalda recta y el core activado, empujando con los talones.",
  },
  {
    id: "b4",
    nombre: "Prensa a 45 grados a una pierna",
    musculo: "Cuádriceps",
    secundarios: ["Glúteos", "Isquiotibiales", "Gemelos"],
    equipo: "Máquina",
    imagen: `${CDN}1425-WWD6FzI.jpg`,
    tecnica: [
      "No bloquees la rodilla al extender",
      "Baja controlando el peso con el cuádriceps",
      "Mantén la espalda contra el respaldo",
    ],
    resumen:
      "Trabaja sobre todo el cuádriceps, con ayuda de los glúteos y los isquiotibiales. Empuja el trineo con una pierna y baja controlando el movimiento. Alterna las piernas después de cada serie.",
  },
  {
    id: "b5",
    nombre: "Peso muerto rumano con mancuernas",
    musculo: "Glúteos",
    secundarios: ["Isquiotibiales", "Espalda baja"],
    equipo: "Mancuernas",
    imagen: `${CDN}1459-rR0LJzx.jpg`,
    tecnica: [
      "Mantén la espalda recta",
      "Siente el estiramiento isquiotibial",
      "Empuja con los talones",
    ],
    resumen:
      "Trabaja sobre todo los glúteos, con ayuda de los isquiotibiales y la espalda baja. Inclínate desde las caderas manteniendo la espalda recta mientras bajas las mancuernas. Empuja con los talones para recuperar la posición.",
  },
  {
    id: "b6",
    nombre: "Jalón en polea",
    musculo: "Espalda",
    secundarios: ["Bíceps", "Antebrazo"],
    equipo: "Polea",
    imagen: `${CDN}0198-RVwzP10.jpg`,
    tecnica: [
      "Junta las escápulas al tirar",
      "Inclínate ligeramente atrás",
      "No uses balanceo",
    ],
    resumen:
      "Trabaja sobre todo la espalda, con ayuda de los bíceps y el antebrazo. Jala la barra hacia tu pecho mientras juntas las escápulas y mantienes la espalda recta.",
  },
  {
    id: "b7",
    nombre: "Elevación lateral con mancuernas",
    musculo: "Hombros",
    secundarios: ["Trapecio"],
    equipo: "Mancuernas",
    imagen: `${CDN}0334-DsgkuIt.jpg`,
    tecnica: [
      "Mantén los codos semi-flexionados",
      "Evita balancear el cuerpo",
      "Controla el movimiento al bajar",
    ],
    resumen:
      "Trabaja sobre todo los hombros, con ayuda del trapecio. Eleva los brazos hacia los lados manteniendo una ligera flexión en los codos. Haz una pausa arriba y baja lentamente los brazos.",
  },
  {
    id: "b8",
    nombre: "Curl con mancuernas alto",
    musculo: "Bíceps",
    secundarios: ["Antebrazo"],
    equipo: "Mancuernas",
    imagen: `${CDN}1664-qAmNMJY.jpg`,
    tecnica: ["Codos fijos", "Aprieta al subir", "No balancees el cuerpo"],
    resumen:
      "Trabaja sobre todo los bíceps, con ayuda del antebrazo. Flexiona las mancuernas al máximo contrayendo los bíceps y mantén el movimiento controlado.",
  },
  {
    id: "b9",
    nombre: "Extensión de tríceps alterna en polea",
    musculo: "Tríceps",
    secundarios: ["Hombros"],
    equipo: "Polea",
    imagen: `${CDN}0149-Gchi5Tr.jpg`,
    tecnica: ["Brazo inmóvil", "Extensión completa", "Controla el regreso"],
    resumen:
      "Trabaja sobre todo los tríceps, con ayuda de los hombros. Con brazo superior paralelo al suelo y codo a 90 grados, extiende el antebrazo hacia atrás, manteniendo el brazo quieto.",
  },
  {
    id: "b10",
    nombre: "Plancha Power Point",
    musculo: "Abdominales",
    secundarios: ["Hombros", "Glúteos"],
    equipo: "Peso corporal",
    imagen: `${CDN}3665-hCjGsRQ.jpg`,
    tecnica: [
      "Mantén los glúteos apretados",
      "No permitas que la cadera caiga",
      "Movimiento controlado brazo a brazo",
    ],
    resumen:
      "Trabaja sobre todo los abdominales, con ayuda de los hombros y los glúteos. Baja a los antebrazos desde la posición de plancha y vuelve a subir. Mantén siempre una línea recta con el cuerpo.",
  },
];

/** Los días de cada rutina de ejemplo, con sus ejercicios de la biblioteca. */
export const DIAS_RUTINAS: Record<
  string,
  {
    nombre: string;
    enfasis: string;
    ejercicios: { id: string; esquema: string }[];
  }[]
> = {
  r1: [
    {
      nombre: "Día A",
      enfasis: "Pecho, cuádriceps y espalda",
      ejercicios: [
        { id: "b1", esquema: "4 × 8–10" },
        { id: "b3", esquema: "3 × 12" },
        { id: "b6", esquema: "3 × 10–12" },
      ],
    },
    {
      nombre: "Día B",
      enfasis: "Énfasis en espalda",
      ejercicios: [
        { id: "b6", esquema: "4 × 10" },
        { id: "b5", esquema: "3 × 10" },
        { id: "b8", esquema: "3 × 12" },
      ],
    },
    {
      nombre: "Día C",
      enfasis: "Énfasis en pierna",
      ejercicios: [
        { id: "b4", esquema: "3 × 12 por pierna" },
        { id: "b5", esquema: "3 × 10" },
        { id: "b7", esquema: "3 × 15" },
        { id: "b10", esquema: "3 × 40 s" },
      ],
    },
  ],
  r2: [
    {
      nombre: "Torso 1",
      enfasis: "Empuje",
      ejercicios: [
        { id: "b1", esquema: "4 × 6–8" },
        { id: "b2", esquema: "3 × 10" },
        { id: "b7", esquema: "3 × 15" },
        { id: "b9", esquema: "3 × 12" },
      ],
    },
    {
      nombre: "Pierna 1",
      enfasis: "Cuádriceps",
      ejercicios: [
        { id: "b3", esquema: "4 × 6–8" },
        { id: "b4", esquema: "3 × 12 por pierna" },
        { id: "b10", esquema: "3 × 40 s" },
      ],
    },
    {
      nombre: "Torso 2",
      enfasis: "Tracción",
      ejercicios: [
        { id: "b6", esquema: "4 × 10" },
        { id: "b8", esquema: "3 × 12" },
      ],
    },
    {
      nombre: "Pierna 2",
      enfasis: "Glúteo e isquios",
      ejercicios: [
        { id: "b5", esquema: "4 × 8" },
        { id: "b4", esquema: "3 × 12 por pierna" },
      ],
    },
  ],
  r3: [
    {
      nombre: "Día 1",
      enfasis: "Cuerpo completo, sin equipo",
      ejercicios: [
        { id: "b10", esquema: "3 × 40 s" },
        { id: "b3", esquema: "3 × 15 sin barra" },
      ],
    },
    {
      nombre: "Día 2",
      enfasis: "Cuerpo completo, sin equipo",
      ejercicios: [
        { id: "b5", esquema: "3 × 12 sin peso" },
        { id: "b10", esquema: "3 × 40 s" },
      ],
    },
  ],
};

/** Los alimentos de cada comida con sus gramos y macros (suman las kcal de la comida). */
export type EjemploAlimento = {
  nombre: string;
  g: number;
  kcal: number;
  p: number;
  c: number;
  gr: number;
  grupo: string;
};

export const ALIMENTOS: Record<string, EjemploAlimento[]> = {
  c1: [
    {
      nombre: "Arroz con frijoles",
      g: 180,
      kcal: 306,
      p: 11,
      c: 55,
      gr: 5,
      grupo: "legumbre",
    },
    {
      nombre: "Huevo",
      g: 100,
      kcal: 143,
      p: 13,
      c: 1,
      gr: 10,
      grupo: "proteina",
    },
    { nombre: "Natilla", g: 30, kcal: 75, p: 1, c: 2, gr: 7, grupo: "lacteo" },
  ],
  c2: [
    {
      nombre: "Yogur griego",
      g: 170,
      kcal: 124,
      p: 17,
      c: 6,
      gr: 3,
      grupo: "lacteo",
    },
    { nombre: "Banano", g: 118, kcal: 101, p: 1, c: 26, gr: 0, grupo: "fruta" },
  ],
  c3: [
    {
      nombre: "Arroz con pollo",
      g: 300,
      kcal: 585,
      p: 38,
      c: 72,
      gr: 15,
      grupo: "mixto",
    },
    {
      nombre: "Ensalada verde",
      g: 100,
      kcal: 25,
      p: 1,
      c: 4,
      gr: 0,
      grupo: "verdura",
    },
  ],
  c4: [
    {
      nombre: "Pan integral",
      g: 60,
      kcal: 152,
      p: 7,
      c: 25,
      gr: 2,
      grupo: "carbohidrato",
    },
    {
      nombre: "Atún en agua",
      g: 80,
      kcal: 135,
      p: 28,
      c: 0,
      gr: 2,
      grupo: "proteina",
    },
  ],
  c5: [
    {
      nombre: "Tortilla de maíz",
      g: 60,
      kcal: 131,
      p: 3,
      c: 27,
      gr: 1,
      grupo: "carbohidrato",
    },
    {
      nombre: "Queso blanco",
      g: 40,
      kcal: 118,
      p: 8,
      c: 1,
      gr: 9,
      grupo: "lacteo",
    },
    {
      nombre: "Vegetales salteados",
      g: 150,
      kcal: 179,
      p: 3,
      c: 14,
      gr: 12,
      grupo: "verdura",
    },
  ],
};

/** Alimentos de la biblioteca de ejemplo, por 100 g (valores de USDA FoodData Central). */
export type EjemploAlimentoBiblio = {
  id: string;
  nombre: string;
  grupo: string;
  categoria: string;
  kcal: number;
  p: number;
  c: number;
  gr: number;
  porcion: { nombre: string; g: number };
};

export const ALIMENTOS_BIBLIO: EjemploAlimentoBiblio[] = [
  {
    id: "a1",
    nombre: "Arroz blanco cocido",
    grupo: "carbohidrato",
    categoria: "Granos",
    kcal: 130,
    p: 2.7,
    c: 28,
    gr: 0.3,
    porcion: { nombre: "1 taza", g: 158 },
  },
  {
    id: "a2",
    nombre: "Frijoles negros cocidos",
    grupo: "legumbre",
    categoria: "Legumbres",
    kcal: 132,
    p: 8.9,
    c: 23.7,
    gr: 0.5,
    porcion: { nombre: "½ taza", g: 86 },
  },
  {
    id: "a3",
    nombre: "Pechuga de pollo cocida",
    grupo: "proteina",
    categoria: "Carnes",
    kcal: 165,
    p: 31,
    c: 0,
    gr: 3.6,
    porcion: { nombre: "1 palma", g: 120 },
  },
  {
    id: "a4",
    nombre: "Huevo entero cocido",
    grupo: "proteina",
    categoria: "Huevos",
    kcal: 155,
    p: 12.6,
    c: 1.1,
    gr: 10.6,
    porcion: { nombre: "1 unidad", g: 50 },
  },
  {
    id: "a5",
    nombre: "Banano",
    grupo: "fruta",
    categoria: "Frutas",
    kcal: 89,
    p: 1.1,
    c: 22.8,
    gr: 0.3,
    porcion: { nombre: "1 mediano", g: 118 },
  },
  {
    id: "a6",
    nombre: "Aguacate",
    grupo: "grasa",
    categoria: "Frutas",
    kcal: 160,
    p: 2,
    c: 8.5,
    gr: 14.7,
    porcion: { nombre: "¼ unidad", g: 50 },
  },
  {
    id: "a7",
    nombre: "Yogur griego descremado",
    grupo: "lacteo",
    categoria: "Lácteos",
    kcal: 59,
    p: 10.2,
    c: 3.6,
    gr: 0.4,
    porcion: { nombre: "1 envase", g: 170 },
  },
  {
    id: "a8",
    nombre: "Avena en hojuelas",
    grupo: "carbohidrato",
    categoria: "Granos",
    kcal: 379,
    p: 13.2,
    c: 67.7,
    gr: 6.5,
    porcion: { nombre: "½ taza", g: 40 },
  },
  {
    id: "a9",
    nombre: "Atún en agua",
    grupo: "proteina",
    categoria: "Pescados",
    kcal: 116,
    p: 25.5,
    c: 0,
    gr: 0.8,
    porcion: { nombre: "1 lata", g: 120 },
  },
  {
    id: "a10",
    nombre: "Tortilla de maíz",
    grupo: "carbohidrato",
    categoria: "Granos",
    kcal: 218,
    p: 5.7,
    c: 44.6,
    gr: 2.9,
    porcion: { nombre: "1 unidad", g: 30 },
  },
];

export const RECIENTES = ["a3", "a1", "a7"];

export const RESTAURANTES = [
  {
    id: "f1",
    nombre: "Soda típica",
    tipo: "Casados y gallo pinto",
    platos: [
      {
        nombre: "Casado con pollo",
        kcal: 780,
        p: 42,
        nota: "Pide más ensalada y medio arroz",
      },
      {
        nombre: "Gallo pinto con huevo",
        kcal: 520,
        p: 22,
        nota: "Sin natilla baja 60 kcal",
      },
      {
        nombre: "Sopa de res",
        kcal: 410,
        p: 30,
        nota: "Buena opción con proteína",
      },
    ],
  },
  {
    id: "f2",
    nombre: "Pollo a la leña",
    tipo: "Pollo y acompañamientos",
    platos: [
      {
        nombre: "¼ de pollo con ensalada",
        kcal: 430,
        p: 45,
        nota: "Sin piel baja 90 kcal",
      },
      {
        nombre: "¼ de pollo con papas",
        kcal: 760,
        p: 44,
        nota: "Las papas suman 330 kcal",
      },
    ],
  },
  {
    id: "f3",
    nombre: "Comida rápida",
    tipo: "Hamburguesas",
    platos: [
      {
        nombre: "Hamburguesa sencilla",
        kcal: 540,
        p: 28,
        nota: "Sin salsas baja 90 kcal",
      },
      {
        nombre: "Ensalada con pollo a la parrilla",
        kcal: 380,
        p: 35,
        nota: "Aderezo aparte",
      },
    ],
  },
];

export const RECETAS = [
  {
    id: "rc1",
    nombre: "Bowl de pollo y aguacate",
    porciones: 2,
    minutos: 20,
    ingredientes: [
      { id: "a3", g: 240 },
      { id: "a1", g: 300 },
      { id: "a6", g: 100 },
      { id: "a2", g: 170 },
    ],
  },
  {
    id: "rc2",
    nombre: "Avena con banano",
    porciones: 1,
    minutos: 5,
    ingredientes: [
      { id: "a8", g: 40 },
      { id: "a5", g: 118 },
      { id: "a7", g: 100 },
    ],
  },
  {
    id: "rc3",
    nombre: "Tortillas con huevo y frijoles",
    porciones: 1,
    minutos: 10,
    ingredientes: [
      { id: "a10", g: 60 },
      { id: "a4", g: 100 },
      { id: "a2", g: 86 },
    ],
  },
];

export const DESPENSA = [
  { id: "a1", hay: true },
  { id: "a2", hay: true },
  { id: "a4", hay: true },
  { id: "a8", hay: false },
  { id: "a5", hay: true },
  { id: "a9", hay: false },
];
