/**
 * La función de cada ejercicio según el Método AMS: qué subdivisión o acción
 * muscular trabaja, si es compuesto o aislado y en qué parte del recorrido le
 * cuesta más al músculo (su perfil de resistencia).
 *
 * POR QUÉ
 *
 * El método elige ejercicios «por su acción biomecánica y su perfil de
 * resistencia» y pide no repetirlos: «dos ejercicios que estimulan el músculo
 * igual son tiempo perdido». El catálogo sólo trae el músculo grueso
 * («hombros», «bíceps»), que no distingue un curl martillo de un curl
 * predicador ni el deltoide medio del posterior. Esta lista cerrada sí.
 *
 * DE DÓNDE SALE
 *
 * Del glosario de músculos y de la tabla «Por grupo muscular» del documento
 * (sección 8). Las marcadas `complemento` no tienen receta en el documento
 * (las nombra, pero no dice cómo trabajarlas) y se agregaron para no dejar
 * ejercicios del catálogo sin casa.
 *
 * Sin dependencias: lo usan la app y el script que clasifica el catálogo.
 */

export const DSF_FUNCTIONS = [
  // Pecho
  {
    id: "pecho_superior",
    label: "Pecho superior",
    grupo: "pecho",
    pista: "press inclinado (máquina, mancuernas o barra)",
  },
  {
    id: "pecho_medio",
    label: "Pecho medio e inferior",
    grupo: "pecho",
    pista: "press plano o declinado, chest press, flexiones, fondos para pecho",
  },
  {
    id: "pecho_aperturas",
    label: "Pecho en aperturas",
    grupo: "pecho",
    pista:
      "aperturas o cruces en polea, pec deck: aducción horizontal sin codo",
  },
  // Hombro
  {
    id: "deltoide_anterior",
    label: "Deltoide anterior",
    grupo: "hombros",
    pista: "press de hombro, press tras nuca, elevación frontal",
  },
  {
    id: "deltoide_medio",
    label: "Deltoide medio",
    grupo: "hombros",
    pista: "elevaciones laterales (polea, mancuerna, máquina)",
  },
  {
    id: "deltoide_posterior",
    label: "Deltoide posterior",
    grupo: "hombros",
    pista: "reverse fly, pájaros, face pull, remo al deltoide posterior",
  },
  {
    id: "manguito_rotador",
    label: "Manguito rotador",
    grupo: "hombros",
    pista: "rotaciones externas o internas",
    complemento: true,
  },
  // Espalda
  {
    id: "dorsal",
    label: "Dorsal (ancho)",
    grupo: "espalda",
    pista:
      "jalones, dominadas, pullover: llevar el brazo de arriba hacia abajo",
  },
  {
    id: "espalda_grosor",
    label: "Espalda media (grosor)",
    grupo: "espalda",
    pista: "remos: llevar el brazo de adelante hacia atrás",
  },
  {
    id: "trapecio",
    label: "Trapecio",
    grupo: "espalda",
    pista: "encogimientos (shrugs)",
  },
  {
    id: "lumbar",
    label: "Espalda baja",
    grupo: "espalda",
    pista: "hiperextensiones y extensiones de columna",
    complemento: true,
  },
  // Brazos
  {
    id: "biceps",
    label: "Bíceps",
    grupo: "biceps",
    pista: "curl con agarre supino: predicador, bayesian, curl en polea",
  },
  {
    id: "braquial",
    label: "Braquial",
    grupo: "biceps",
    pista: "curl martillo (agarre neutro)",
  },
  {
    id: "braquiorradial",
    label: "Braquiorradial",
    grupo: "antebrazo",
    pista: "reverse curl (agarre prono)",
  },
  {
    id: "antebrazo",
    label: "Antebrazo y agarre",
    grupo: "antebrazo",
    pista: "curl o extensión de muñeca, agarre",
    complemento: true,
  },
  {
    id: "triceps_larga",
    label: "Tríceps (cabeza larga)",
    grupo: "triceps",
    pista: "extensiones con el brazo arriba: katana, extensión sobre la cabeza",
  },
  {
    id: "triceps_lateral",
    label: "Tríceps (cabeza lateral)",
    grupo: "triceps",
    pista: "pushdown con cuerda o barra, extensiones con el brazo pegado",
  },
  {
    id: "triceps_compuesto",
    label: "Tríceps en press",
    grupo: "triceps",
    pista: "press cerrado, fondos para tríceps, flexiones diamante",
  },
  // Pierna
  {
    id: "cuadriceps_compuesto",
    label: "Cuádriceps en compuesto",
    grupo: "cuadriceps",
    pista: "sentadilla (hack, péndulo, Smith, barra), prensa, búlgara, zancada",
  },
  {
    id: "cuadriceps_aislado",
    label: "Cuádriceps aislado",
    grupo: "cuadriceps",
    pista: "extensión de cuádriceps",
  },
  {
    id: "isquios_flexion",
    label: "Isquios (flexión de rodilla)",
    grupo: "isquios",
    pista: "curl femoral sentado, acostado o de pie",
  },
  {
    id: "isquios_bisagra",
    label: "Isquios y glúteo (bisagra)",
    grupo: "isquios",
    pista: "peso muerto rumano, buenos días, peso muerto piernas rígidas",
  },
  {
    id: "gluteo_extension",
    label: "Glúteo (extensión de cadera)",
    grupo: "gluteos",
    pista: "hip thrust, puente, patada de glúteo",
  },
  {
    id: "gluteo_abduccion",
    label: "Glúteo medio (abducción)",
    grupo: "gluteos",
    pista: "máquina de abductores, abducción con banda o polea",
    complemento: true,
  },
  {
    id: "aductores",
    label: "Aductores",
    grupo: "cuadriceps",
    pista: "máquina de aductores, aducción en polea",
  },
  {
    id: "gemelo",
    label: "Gemelo",
    grupo: "gemelos",
    pista: "elevación de talones con la rodilla estirada (de pie, prensa)",
  },
  {
    id: "soleo",
    label: "Sóleo",
    grupo: "gemelos",
    pista: "elevación de talones con la rodilla doblada (sentado)",
    complemento: true,
  },
  // Tronco
  {
    id: "abdomen",
    label: "Abdomen (flexión)",
    grupo: "abdomen",
    pista: "crunch declinado, crunch en polea, elevación de piernas",
  },
  {
    id: "core",
    label: "Core (estabilidad y giro)",
    grupo: "abdomen",
    pista: "planchas, antirrotación, rueda, giros, oblicuos",
  },
  // Fuera de la rutina de pesas
  {
    id: "no_fuerza",
    label: "Fuera de la rutina de pesas",
    grupo: null,
    pista:
      "estiramientos, movilidad, cardio, saltos y pliometría, calentamiento, olímpicos y balísticos (cargada, arrancada, swing), strongman",
  },
] as const;

export type DsfFunction = (typeof DSF_FUNCTIONS)[number]["id"];

export const DSF_FUNCTION_IDS = DSF_FUNCTIONS.map((f) => f.id) as [
  DsfFunction,
  ...DsfFunction[],
];

export const DSF_KINDS = ["compuesto", "aislado"] as const;
export type DsfKind = (typeof DSF_KINDS)[number];

/**
 * Dónde le cuesta más al músculo. «estirado» = al fondo del recorrido
 * (bayesian, katana, RDL); «acortado» = arriba, con el músculo contraído
 * (elevación lateral con mancuerna, curl femoral acostado); «medio» = en el
 * centro o parejo.
 */
export const DSF_PROFILES = ["estirado", "medio", "acortado"] as const;
export type DsfProfile = (typeof DSF_PROFILES)[number];

export const DSF_PROFILE_LABEL: Record<DsfProfile, string> = {
  estirado: "más duro estirado",
  medio: "más duro a la mitad",
  acortado: "más duro contraído",
};

const POR_ID = new Map<string, (typeof DSF_FUNCTIONS)[number]>(
  DSF_FUNCTIONS.map((f) => [f.id, f]),
);

export function dsfFunction(id: string | null | undefined) {
  return id ? POR_ID.get(id) : undefined;
}

export function isDsfFunction(id: unknown): id is DsfFunction {
  return typeof id === "string" && POR_ID.has(id);
}

/**
 * Qué funciones caben en cada músculo principal del catálogo. Sirve para
 * marcar como dudosa una clasificación que no cuadra con el músculo que trae
 * el ejercicio (puede ser el catálogo el que se equivoca: el pullover viene
 * como «pecho»).
 */
export const FUNCIONES_POR_MUSCULO: Record<string, readonly DsfFunction[]> = {
  pecho: [
    "pecho_superior",
    "pecho_medio",
    "pecho_aperturas",
    "triceps_compuesto",
    "dorsal",
  ],
  hombros: [
    "deltoide_anterior",
    "deltoide_medio",
    "deltoide_posterior",
    "manguito_rotador",
    "trapecio",
  ],
  "hombro anterior": ["deltoide_anterior"],
  "hombro posterior": ["deltoide_posterior"],
  espalda: ["dorsal", "espalda_grosor", "deltoide_posterior", "trapecio"],
  "espalda baja": ["lumbar", "isquios_bisagra", "gluteo_extension"],
  trapecio: ["trapecio", "espalda_grosor", "deltoide_medio"],
  biceps: ["biceps", "braquial", "braquiorradial"],
  antebrazo: ["antebrazo", "braquiorradial", "braquial"],
  triceps: [
    "triceps_larga",
    "triceps_lateral",
    "triceps_compuesto",
    "pecho_medio",
  ],
  cuadriceps: ["cuadriceps_compuesto", "cuadriceps_aislado", "aductores"],
  isquiotibiales: ["isquios_flexion", "isquios_bisagra"],
  gluteos: [
    "gluteo_extension",
    "gluteo_abduccion",
    "cuadriceps_compuesto",
    "isquios_bisagra",
  ],
  abductores: ["gluteo_abduccion"],
  aductores: ["aductores"],
  gemelos: ["gemelo", "soleo"],
  abdominales: ["abdomen", "core"],
  core: ["abdomen", "core"],
  oblicuos: ["core"],
};

/**
 * Lo que la ficha dice de un ejercicio: «Deltoide medio», «también:
 * Trapecio», «Aislado · más duro contraído». `null` sin clasificar o si no es
 * de fuerza (un estiramiento no tiene función que cuidar).
 */
export function describeDsf(e: {
  dsfFunction?: string | null;
  dsfSecondary?: string[];
  dsfProfile?: string | null;
  dsfKind?: string | null;
}): { funcion: string; tambien: string[]; detalle: string | null } | null {
  const fn = dsfFunction(e.dsfFunction);
  if (!fn || fn.id === "no_fuerza") return null;
  const tambien = (e.dsfSecondary ?? []).flatMap((id) => {
    const s = dsfFunction(id);
    return s && s.id !== "no_fuerza" ? [s.label] : [];
  });
  const kind = e.dsfKind === "compuesto" || e.dsfKind === "aislado";
  const perfil =
    e.dsfProfile && e.dsfProfile in DSF_PROFILE_LABEL
      ? DSF_PROFILE_LABEL[e.dsfProfile as DsfProfile]
      : null;
  const detalle = [
    kind ? (e.dsfKind === "compuesto" ? "Compuesto" : "Aislado") : null,
    perfil,
  ]
    .filter(Boolean)
    .join(" · ");
  return { funcion: fn.label, tambien, detalle: detalle || null };
}

/** `true` si la función cuadra con el músculo principal del catálogo. */
export function fitsPrimaryMuscle(
  fn: DsfFunction,
  primaryMuscle: string,
): boolean {
  if (fn === "no_fuerza") return true;
  const permitidas = FUNCIONES_POR_MUSCULO[primaryMuscle];
  return !permitidas || permitidas.includes(fn);
}
