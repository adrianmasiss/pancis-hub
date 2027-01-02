import type {
  Acabado,
  AcabadoId,
  DisenoId,
  Mov,
  Piel,
  Variante,
} from "./estado";
import { P } from "./rutas";

/**
 * Los diseños para elegir del paso 2. «Actual» es lo que ya está en el
 * prototipo; A y B son propuestas con las mismas piezas de la app (vidrio,
 * superficies, acento, curvas). Se cambian en vivo desde el panel de prueba.
 */
export const DISENOS: {
  id: DisenoId;
  nombre: string;
  donde: string;
  href: string;
  opciones: { value: Variante; label: string; idea: string }[];
}[] = [
  {
    id: "cambiar",
    nombre: "Cambiar hoy",
    donde: "Hoy, al final",
    href: P.hoy,
    opciones: [
      { value: "actual", label: "Actual", idea: "Botón y chips" },
      {
        value: "a",
        label: "Tarjeta",
        idea: "Las 4 razones a la vista, dentro de Hoy",
      },
      {
        value: "b",
        label: "Isla",
        idea: "Barra de vidrio y un mosaico con lo que cambia",
      },
    ],
  },
  {
    id: "cardio",
    nombre: "Cardio",
    donde: "Entrenar › Hoy",
    href: P.entrenar,
    opciones: [
      { value: "actual", label: "Actual", idea: "Tarjeta con botón" },
      { value: "a", label: "Anillo", idea: "Anillo de la semana y «+» a mano" },
      {
        value: "b",
        label: "Un toque",
        idea: "Cada tipo de cardio se agrega con un toque",
      },
    ],
  },
  {
    id: "opciones",
    nombre: "Opciones del ejercicio",
    donde: "Sesión › ⋯",
    href: P.sesion,
    opciones: [
      { value: "actual", label: "Actual", idea: "Lista de 5 acciones" },
      {
        value: "a",
        label: "Mosaico",
        idea: "Lo más usado grande; saltar, aparte",
      },
      {
        value: "b",
        label: "Ficha",
        idea: "El ejercicio arriba y acciones rápidas en fila",
      },
    ],
  },
  {
    id: "explorar",
    nombre: "Explorar",
    donde: "Nutrición › Explorar",
    href: `${P.nutricion}?vista=explorar`,
    opciones: [
      { value: "actual", label: "Actual", idea: "Dos grupos de filas" },
      {
        value: "a",
        label: "Bento",
        idea: "Mosaico: lo principal grande, lo demás chico",
      },
      {
        value: "b",
        label: "Estante",
        idea: "Tarjetas que se deslizan, con lo que hay dentro",
      },
    ],
  },
  {
    id: "copiloto",
    nombre: "Copiloto",
    donde: "✦ Preguntar, en cualquier sección",
    href: P.hoy,
    opciones: [
      { value: "actual", label: "Actual", idea: "Hoja con sugerencias" },
      {
        value: "a",
        label: "Contexto",
        idea: "Muestra qué datos tuyos usa antes de preguntar",
      },
      {
        value: "b",
        label: "Pantalla",
        idea: "Pantalla completa, como un chat",
      },
    ],
  },
  {
    id: "primeruso",
    nombre: "Primer uso",
    donde: "Recorrido y bienvenida",
    href: P.recorrido,
    opciones: [
      { value: "actual", label: "Actual", idea: "Icono y texto" },
      {
        value: "a",
        label: "Historias",
        idea: "Barras arriba y la app de fondo",
      },
      {
        value: "b",
        label: "Vista previa",
        idea: "Cada pantalla muestra una pieza real de la app",
      },
    ],
  },
];

/**
 * Paso 4: pieles de los componentes inspiradas en cómo se ven las piezas de
 * Spotify, Netflix y Disney+ (tarjetas, botones, chips, filas). El orden de
 * las pantallas no cambia; el color sigue siendo el naranja de la app.
 */
export const PIELES: { value: Piel; label: string; idea: string }[] = [
  { value: "actual", label: "Actual", idea: "Vidrio, curvas amplias y brillo" },
  {
    value: "spotify",
    label: "Spotify",
    idea: "Planas y sin bordes, carátulas cuadradas, botones píldora en negrita",
  },
  {
    value: "netflix",
    label: "Netflix",
    idea: "Esquinas casi rectas, botones rectangulares, pestañas subrayadas",
  },
  {
    value: "disney",
    label: "Disney+",
    idea: "Marco fino que se enciende al tocar, sombra profunda, MAYÚSCULAS",
  },
];

/**
 * Paso 5: propuestas de movimiento y detalle. Mismas pantallas, mismo orden y
 * mismos toques; cambia cómo responde la app. Cada una tiene un momento
 * principal propio y todas respetan «reducir movimiento».
 */
export const MOVS: { value: Mov; label: string; idea: string }[] = [
  { value: "actual", label: "Actual", idea: "Entrada escalonada y anillo" },
  {
    value: "pulso",
    label: "Pulso",
    idea: "Cada toque suelta una onda naranja y las cifras cuentan hasta su valor",
  },
  {
    value: "luz",
    label: "Luz",
    idea: "Las superficies se materializan y un reflejo sigue a tu dedo",
  },
  {
    value: "cinetico",
    label: "Cinético",
    idea: "Las cifras ruedan como un marcador y los títulos suben de una ranura",
  },
];

/**
 * Paso 6: tres direcciones nuevas para cada pieza elegida. Misma función, mismo
 * lugar y mismos toques; cambia el diseño de la pieza. Ninguna lleva una
 * tarjeta dentro de otra.
 */
export const ACABADOS: { value: Acabado; label: string; idea: string }[] = [
  {
    value: "elegido",
    label: "Elegido",
    idea: "El diseño que elegiste en el paso 3",
  },
  {
    value: "aurora",
    label: "Aurora",
    idea: "Una luz naranja viva detrás de la pieza, iconos con halo y progreso que brilla",
  },
  {
    value: "monolito",
    label: "Monolito",
    idea: "Editorial: tipografía grande, líneas finas, números 01·02 y el naranja solo en lo que tocas",
  },
  {
    value: "relieve",
    label: "Relieve",
    idea: "Táctil: piezas en relieve que se hunden al tocarlas y se inclinan con el dedo",
  },
];

/** Las piezas elegidas que tienen rediseño, y dónde verlas. */
export const PIEZAS_ACABADO: {
  id: AcabadoId;
  nombre: string;
  href: string;
}[] = [
  { id: "cambiar", nombre: "Isla · Cambiar hoy", href: P.hoy },
  { id: "cardio", nombre: "Cardio · Un toque", href: P.entrenar },
  { id: "opciones", nombre: "Ficha del ejercicio", href: P.sesion },
  {
    id: "explorar",
    nombre: "Bento · Explorar",
    href: `${P.nutricion}?vista=explorar`,
  },
  { id: "primeruso", nombre: "Historias · Primer uso", href: P.recorrido },
];
