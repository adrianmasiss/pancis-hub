/**
 * El Método AMS como conocimiento consultable por la IA.
 *
 * Es la base de todas las recomendaciones de la app. Desde la versión de
 * dic 2026 del documento, su propia base es la sección 0B (evidencia de alto
 * nivel): las reglas del coach valen dentro de esos rangos y, si la
 * contradicen, gana la evidencia y la postura del coach se dice como opinión.
 * Frente a ideas generales de internet, sigue ganando el método.
 *
 * Los dos documentos juntos pesan ~27 mil tokens, y el copiloto reenvía el
 * prompt de sistema en cada paso de su bucle de herramientas. Mandarlos
 * enteros agotaría el límite por minuto del plan gratuito de Gemini, así que
 * se parten por sección:
 *
 * - El núcleo (instrucciones y principios) viaja SIEMPRE.
 * - Las secciones por tema se eligen con disparadores por palabras, igual que
 *   las fórmulas en `assistant/lib/grounding.ts`: barato, testeable y sin
 *   gastar una llamada al modelo para decidir qué contexto darle al modelo.
 * - Las plantillas (R1–R17, D1–D17) y el glosario se piden con la
 *   herramienta `consultar_metodo` cuando hacen falta.
 *
 * Todo puro.
 */
import {
  BASE_MD,
  CIENTIFICA_MD,
  PLANTILLAS_MD,
} from "../knowledge/content.generated";

export type MethodSection = {
  /** Id estable: «nutricion», «R1», «D16», «menu-rutinas»… */
  id: string;
  /** Título tal como aparece en el documento. */
  title: string;
  body: string;
  doc: "base" | "plantillas" | "cientifica";
};

/** Ids de las secciones numeradas del documento principal. */
const BASE_IDS: Record<number, string> = {
  0: "instrucciones",
  1: "principios",
  2: "glosario",
  3: "fase",
  4: "calculos",
  5: "nutricion",
  6: "vida-social",
  7: "despues-deficit",
  8: "entrenamiento",
  9: "metricas",
  10: "recuperacion",
  11: "ejemplos",
  12: "evidencia",
  13: "fuentes",
  14: "directorio",
};

/** Secciones intercaladas («0B.», «11B.») y subtítulos del documento. */
const BASE_EXTRA_IDS: Record<string, string> = {
  "0B": "ciencia",
  "11B": "videos",
  "detalle-por-video-lectura-completa": "videos-detalle",
};

export function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function slug(title: string): string {
  return normalize(title)
    .replace(/\\/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
    .replace(/-$/, "");
}

/** Títulos de nivel 2 de las plantillas con un id corto y estable. */
const PLANTILLAS_IDS: Record<string, string> = {
  "como-usar-estas-plantillas": "reglas-comunes",
  "menu-de-rutinas": "menu-rutinas",
  "rutinas-con-enfasis": "rutinas-enfasis",
  "alimentos-base-y-sus-macros": "alimentos-base",
  "planes-de-comida-de-un-dia-2200-kcal": "menu-comidas",
  "comidas-intercambiables-equivalencias-y": "equivalencias",
  "guia-para-que-la-ia-cree-nuevas-rutinas": "guia-crear",
};

/**
 * Secciones de la Base científica: respaldo secundario. Los documentos
 * principales mandan; esta da el nivel de evidencia y cubre lo que ellos no.
 */
const CIENCIA_IDS: Record<number, string> = {
  0: "ciencia-uso",
  1: "ciencia-balance",
  2: "ciencia-proteina",
  3: "ciencia-carbos",
  4: "ciencia-hipertrofia",
  5: "ciencia-fuerza",
  6: "ciencia-cardio",
  7: "ciencia-sueno",
  8: "ciencia-suplementos",
  9: "ciencia-hidratacion",
  10: "ciencia-resumen",
  11: "ciencia-contraste",
  12: "ciencia-referencias",
};

function idFor(doc: MethodSection["doc"], level: 2 | 3, title: string): string {
  if (doc === "cientifica")
    return CIENCIA_IDS[Number(/^(\d+)\./.exec(title)?.[1])] ?? slug(title);
  if (doc === "base") {
    const extra = /^(\d+B)\./.exec(title)?.[1];
    if (extra && BASE_EXTRA_IDS[extra]) return BASE_EXTRA_IDS[extra];
    const n = Number(/^(\d+)\./.exec(title)?.[1]);
    return BASE_IDS[n] ?? BASE_EXTRA_IDS[slug(title)] ?? slug(title);
  }
  if (level === 3) {
    const code = /^([RD]\d+)\b/.exec(title)?.[1];
    if (code) return code;
  }
  const s = slug(title);
  return PLANTILLAS_IDS[s] ?? s;
}

/**
 * Parte un documento por sus títulos. En el principal sólo hay nivel 2; en
 * las plantillas cada R y cada D (nivel 3) es una sección propia. Las
 * secciones sin cuerpo (títulos que sólo agrupan) se descartan.
 */
export function parseSections(
  md: string,
  doc: MethodSection["doc"],
): MethodSection[] {
  const sections: MethodSection[] = [];
  let current: { level: 2 | 3; title: string; lines: string[] } | null = null;
  const flush = () => {
    if (!current) return;
    const body = current.lines.join("\n").trim();
    if (body)
      sections.push({
        id: idFor(doc, current.level, current.title),
        title: current.title,
        body,
        doc,
      });
  };
  for (const line of md.split("\n")) {
    const heading = /^(##|###) (.+)$/.exec(line);
    if (heading) {
      flush();
      current = {
        level: heading[1] === "##" ? 2 : 3,
        title: (heading[2] ?? "").replace(/\\/g, "").trim(),
        lines: [],
      };
    } else if (current) {
      current.lines.push(line);
    }
  }
  flush();
  return sections;
}

export const METHOD_SECTIONS: readonly MethodSection[] = [
  ...parseSections(BASE_MD, "base"),
  ...parseSections(PLANTILLAS_MD, "plantillas"),
  // Solo nivel 2: las subsecciones (11.1, 11.2…) van dentro de su sección.
  ...parseSections(CIENTIFICA_MD.replace(/^### /gm, "#### "), "cientifica"),
];

const BY_ID = new Map(METHOD_SECTIONS.map((s) => [s.id.toLowerCase(), s]));

export function getMethodSection(id: string): MethodSection | undefined {
  return BY_ID.get(id.trim().toLowerCase());
}

/** Lo que nunca le sirve a la IA: la lista de reels y enlaces. */
const NEVER_SENT = new Set([
  "fuentes",
  "directorio",
  "videos-detalle",
  "ciencia-referencias",
]);

/** Ids que la herramienta puede pedir, para el enum de su esquema. */
export const METHOD_SECTION_IDS = METHOD_SECTIONS.map((s) => s.id).filter(
  (id) => !NEVER_SENT.has(id),
) as [string, ...string[]];

export function formatSection(section: MethodSection): string {
  if (section.doc === "cientifica")
    return `### Base científica (respaldo secundario) — ${section.title}\n${section.body}`;
  return `### Método AMS — ${section.title}\n${section.body}`;
}

/**
 * El núcleo que va en el prompt de sistema de toda IA de la app: cómo
 * responder, los límites y los 15 principios.
 */
/**
 * Viaja siempre: instrucciones, la base científica (0B, desde dic 2026 la
 * base de todo: si el coach contradice la evidencia de alto nivel, gana la
 * evidencia) y los principios. Los enlaces se quitan para ahorrar tokens;
 * el título de cada fuente queda.
 */
export const METHOD_CORE = [
  ...["instrucciones", "ciencia", "principios"]
    .map((id) => getMethodSection(id))
    .filter((s): s is MethodSection => !!s)
    .map((s) => compact(formatSection(s), s.id === "ciencia")),
  scienceCorrections(),
].join("\n\n");

/**
 * Jerarquía (dic 2026): el documento principal da la cifra por defecto; la
 * Base científica da el margen para variar con criterio. Solo se quita lo
 * que la evidencia marca «Se corrige» (§11) o el documento marca «No» (0B).
 */
function scienceCorrections(): string {
  const contraste = getMethodSection("ciencia-contraste");
  const filas = (contraste ? formatSection(contraste) : "")
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map((l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim()),
    )
    .filter((c) => c.length === 4 && c[1] === "Se corrige")
    .map(
      ([regla = "", , aplicar = ""]) =>
        `- ${regla.replace(/"/g, "")} → ${aplicar}`,
    );
  return [
    "## Cifras del método y su margen (Base científica)",
    "La cifra del método es la de partida. Puedes variar dentro del margen cuando la persona o los datos lo justifican, y dices por qué y con qué sección:",
    "- Proteína: 1,6 g/kg de peso corporal. Variante: en déficit con poca grasa (≤12 %) 2,0, en el agresivo 2,2; tope 2,2 (2,4 en déficit).",
    "- Grasa: 20 % de las calorías, nunca menos; hasta ~30 %. Si hay que bajar calorías, salen de los carbohidratos.",
    "- Series: 2 por ejercicio. Variante: 3 en ejercicios de músculos prioritarios o si un músculo no llega a ~10 series a la semana (punto de partida, no techo; hasta ~20 según respuesta). No todos los ejercicios llevan lo mismo y cambia entre bloques. ~6–11 por músculo en una sesión.",
    "- Repeticiones 6–10 (aislados hasta 10–15), 0–2 RIR. Descanso 3–5 min en compuestos y 2–3 en aislados; más de 60 s ya rinde.",
    "- Pasos: 10 000 (sirven para el gasto en déficit); para salud, 7000–8000 ya dan la mayor parte del beneficio; desde los 60 años, 8000.",
    "## Correcciones de la Base científica (se aplican siempre)",
    ...filas,
  ].join("\n");
}

/** Sin enlaces; en la tabla de la 0B, sin la columna de la fuente. */
function compact(text: string, dropSourceColumn: boolean): string {
  const noLinks = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  if (!dropSourceColumn) return noLinks;
  return noLinks
    .split("\n")
    .map((line) => {
      if (!line.startsWith("|")) return line;
      const cells = line.split(" | ");
      return cells.length >= 4
        ? cells.filter((_, i) => i !== 2).join(" | ")
        : line;
    })
    .join("\n");
}

/**
 * Disparadores por tema. Sin tildes: el mensaje se normaliza antes. Un tema
 * pesa más cuantos más disparadores encuentra.
 */
const TOPICS: Record<string, string[]> = {
  fase: [
    "fase",
    "volumen",
    "definicion",
    "definir",
    "deficit",
    "superavit",
    "bulk",
    "cut",
    "recompos",
    "% de grasa",
    "porcentaje de grasa",
    "skinny",
    "marcado",
    "bajar grasa",
    "ganar musculo",
  ],
  calculos: [
    "caloria",
    "kcal",
    "macro",
    "proteina",
    "grasas",
    "carbo",
    "fibra",
    "mantenimiento",
    "cuanto debo comer",
    "cuanto como",
  ],
  nutricion: [
    "carbo",
    "proteina",
    "fibra",
    "comida",
    "comer",
    "desayun",
    "almuerzo",
    "cena",
    "low carb",
    "keto",
    "carb cycling",
    "azucar",
    "pan",
    "ayuno",
    "sodio",
    "cafeina",
    "superfood",
    "intestin",
    "cocinar",
  ],
  "vida-social": [
    "fiesta",
    "boda",
    "alcohol",
    "cerveza",
    "trago",
    "restaurante",
    "comer afuera",
    "cena afuera",
    "diciembre",
    "navidad",
    "cheat",
    "banking",
    "salida",
  ],
  "despues-deficit": [
    "reverse",
    "diet break",
    "termine",
    "terminar el deficit",
    "despues del deficit",
    "crecimiento",
    "volumen",
    "techo metabolico",
    "recuperar la grasa",
    "rebote",
  ],
  entrenamiento: [
    "rutina",
    "entren",
    "ejercicio",
    "series",
    "reps",
    "repeticion",
    "descanso entre",
    "gimnasio",
    "gym",
    "split",
    "full body",
    "upper",
    "lower",
    "fallo",
    "rir",
    "cardio",
    "correr",
    "deporte",
    "bicep",
    "tricep",
    "hombro",
    "pierna",
    "gluteo",
    "espalda",
    "pecho",
    "progres",
    "estirar",
    "cinturon",
    "tonificar",
    "mente-musculo",
    "mente musculo",
  ],
  metricas: [
    "estanc",
    "no bajo",
    "no baja",
    "no bajo de peso",
    "meseta",
    "pesarme",
    "bascula",
    "inbody",
    "bioimpedancia",
    "foto",
    "fotos",
    "pasos",
    "medir",
    "tendencia",
    "subi de peso",
  ],
  recuperacion: [
    "sueno",
    "dormir",
    "duermo",
    "melatonina",
    "magnesio",
    "ashwagandha",
    "suplement",
    "creatina",
    "hormona",
    "testosterona",
    "trt",
    "peptido",
    "nicotina",
    "hielo",
    "estres",
    "cortisol",
    "energia",
    "cansad",
  ],
  evidencia: ["estudio", "evidencia", "cientific", "ciencia", "paper"],
  "menu-rutinas": [
    "rutina",
    "split",
    "cuantos dias",
    "plan de entrenamiento",
    "programa",
  ],
  "guia-crear": [
    "crea",
    "crear",
    "creame",
    "arma",
    "armar",
    "armame",
    "disena",
    "hazme",
    "nueva rutina",
    "nuevo plan",
  ],
  "menu-comidas": [
    "plan de comida",
    "menu",
    "que como",
    "que comer",
    "dieta",
    "meal prep",
    "ideas de comida",
  ],
  videos: [
    "youtube",
    "video",
    "walking pad",
    "techo metabolico",
    "cerca del fallo",
  ],
  equivalencias: [
    "porcion",
    "equivalen",
    "intercambi",
    "cambiar el",
    "en vez de",
    "sustitu",
    "escalar",
  ],
};

/**
 * Los disparadores cortos van como palabra entera: «pan» no debe disparar con
 * «pantorrilla» ni con «español». Los largos valen como prefijo o dentro de
 * una frase («entren» cubre entreno, entrenar, entrenamiento).
 */
function matches(text: string, trigger: string): boolean {
  if (trigger.length > 4) return text.includes(trigger);
  return new RegExp(`(^|[^a-z0-9])${trigger}($|[^a-z0-9])`).test(text);
}

/** Tope de secciones por tema que acompañan a una pregunta. */
const MAX_TOPIC_SECTIONS = 3;

/**
 * Las secciones del método que tratan el mensaje, de la más a la menos
 * pertinente. Vacío si nada dispara: el núcleo y la herramienta bastan.
 */
export function selectMethodSections(
  message: string,
  max = MAX_TOPIC_SECTIONS,
): MethodSection[] {
  const text = normalize(message);
  return Object.entries(TOPICS)
    .map(([id, triggers]) => ({
      id,
      score: triggers.filter((t) => matches(text, t)).length,
    }))
    .filter((t) => t.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((t) => getMethodSection(t.id)!)
    .filter(Boolean);
}

/** Disparadores de la Base científica. Sin tildes, como `TOPICS`. */
const CIENCIA_TOPICS: Record<string, string[]> = {
  "ciencia-balance": [
    "deficit",
    "superavit",
    "recompos",
    "diet break",
    "pausa",
    "bajar grasa",
    "perder grasa",
    "ganar musculo",
    "kilos por semana",
    "kg por semana",
    "cuanto bajar",
    "rapido",
  ],
  "ciencia-proteina": [
    "proteina",
    "whey",
    "caseina",
    "rinon",
    "vegano",
    "vegetarian",
    "por comida",
  ],
  "ciencia-carbos": [
    "carbo",
    "grasas",
    "fibra",
    "keto",
    "low carb",
    "ayuno",
    "ultraprocesad",
    "procesad",
    "ventana",
    "horario de comida",
  ],
  "ciencia-hipertrofia": [
    "series",
    "volumen de entren",
    "fallo",
    "rir",
    "repeticion",
    "reps",
    "descanso entre",
    "rango de movimiento",
    "frecuencia",
    "hipertrofia",
  ],
  "ciencia-fuerza": [
    "fuerza",
    "1rm",
    "progres",
    "estanc",
    "deload",
    "descarga",
    "sobreentren",
    "registro de cargas",
  ],
  "ciencia-cardio": [
    "cardio",
    "pasos",
    "caminar",
    "correr",
    "hiit",
    "bicicleta",
    "en ayunas",
  ],
  "ciencia-sueno": ["sueno", "dormir", "duermo", "insomnio", "cafe", "cafeina"],
  "ciencia-suplementos": [
    "suplement",
    "creatina",
    "vitamina",
    "magnesio",
    "omega",
    "bcaa",
    "beta-alanina",
    "pre-entreno",
    "preentreno",
    "testosterona",
    "peptido",
    "quemador",
  ],
  "ciencia-hidratacion": [
    "agua",
    "hidrat",
    "deshidrat",
    "electrolit",
    "alcohol",
    "cerveza",
    "trago",
    "estres",
  ],
  "ciencia-contraste": [
    "evidencia",
    "estudio",
    "cientific",
    "ciencia",
    "mito",
    "es verdad",
    "es cierto",
  ],
};

/**
 * La sección de la Base científica que respalda el mensaje (una sola, para
 * no gastar tokens): respaldo secundario de las secciones del método.
 */
export function selectScienceSection(
  message: string,
): MethodSection | undefined {
  const text = normalize(message);
  const best = Object.entries(CIENCIA_TOPICS)
    .map(([id, triggers]) => ({
      id,
      score: triggers.filter((t) => matches(text, t)).length,
    }))
    .filter((t) => t.score > 0)
    .sort((a, b) => b.score - a.score)[0];
  return best ? getMethodSection(best.id) : undefined;
}

export type MethodExample = { question: string; answer: string };

/** Las preguntas y respuestas modelo de la sección 11. */
export const METHOD_EXAMPLES: readonly MethodExample[] = (
  getMethodSection("ejemplos")?.body ?? ""
)
  .split("\n")
  .flatMap((line) => {
    const m = /^\*\*P: "(.+?)"\*\* R: (.+)$/.exec(line.trim());
    return m?.[1] && m[2] ? [{ question: m[1], answer: m[2] }] : [];
  });

const STOPWORDS = new Set(
  "como para pero esta este esto tengo quiero puedo hago hacer cuanto cuanta cuantos cuantas porque sobre entre desde hasta tiene tienen estoy estar mucho poco solo cada todo todos muy mas menos ahora".split(
    " ",
  ),
);

function words(text: string): Set<string> {
  return new Set(
    normalize(text)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w)),
  );
}

/**
 * Las respuestas modelo más parecidas a la pregunta, para que la IA copie el
 * tono y la lógica. Por palabras en común; sin coincidencias, ninguna.
 */
export function pickMethodExamples(message: string, max = 2): MethodExample[] {
  const asked = words(message);
  return METHOD_EXAMPLES.map((example) => ({
    example,
    score: [...words(example.question)].filter((w) => asked.has(w)).length,
  }))
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((e) => e.example);
}

/** Filas del glosario (y de otras tablas) que mencionan un término. */
export function lookupGlossary(term: string, max = 6): string[] {
  const wanted = normalize(term).trim();
  if (wanted.length < 2) return [];
  return METHOD_SECTIONS.filter((s) => s.id === "glosario")
    .flatMap((s) => s.body.split("\n"))
    .filter(
      (line) =>
        line.startsWith("|") &&
        !line.startsWith("| ---") &&
        normalize(line.split("|")[1] ?? "").includes(wanted),
    )
    .slice(0, max);
}

/**
 * El bloque de contexto del método para una pregunta: secciones por tema y
 * respuestas modelo. Cadena vacía si no hay nada que agregar al núcleo.
 */
export function methodContextFor(message: string): {
  text: string;
  sections: MethodSection[];
} {
  const science = selectScienceSection(message);
  const sections = [
    ...selectMethodSections(message),
    ...(science ? [science] : []),
  ];
  const examples = pickMethodExamples(message);
  const parts = sections.map(formatSection);
  if (examples.length)
    parts.push(
      "### Respuestas modelo del método (adapta el tono y la lógica, no copies)\n" +
        examples.map((e) => `P: ${e.question}\nR: ${e.answer}`).join("\n\n"),
    );
  return { text: parts.join("\n\n"), sections };
}

/**
 * Una plantilla de rutina con las que nombra: la R6 dice «Full body A (R1)»
 * y la R8 «Igual que R2», así que sin ellas no hay ejercicios que adaptar.
 * Un solo nivel de referencias, que es lo que usan los documentos.
 */
export function templateWithReferences(id: string): MethodSection[] {
  const main = getMethodSection(id);
  if (!main) return [];
  const referenced = [...new Set(main.body.match(/\bR\d{1,2}\b/g) ?? [])]
    .filter((ref) => ref.toLowerCase() !== main.id.toLowerCase())
    .map((ref) => getMethodSection(ref))
    .filter((section): section is MethodSection => section !== undefined);
  return [main, ...referenced];
}
