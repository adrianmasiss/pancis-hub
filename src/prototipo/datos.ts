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
