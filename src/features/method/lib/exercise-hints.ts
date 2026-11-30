/**
 * Equivalencias entre los ejercicios de las plantillas del Método DSF (en
 * inglés, como los nombra el coach) y el catálogo de la app (en español).
 *
 * Sin esto la IA sólo veía 12 ejercicios por músculo en orden alfabético, y
 * los que la plantilla pedía («Prensa de pierna», «Curl femoral sentado»)
 * quedaban fuera: elegía «Arrancada» por «squat machine». Medido el
 * 2026-11-25 generando una R1.
 *
 * Cada pista: un patrón que reconoce el ejercicio en el texto de la plantilla
 * y los patrones de nombres del catálogo, de más a menos preferido. Todo sin
 * tildes y en minúsculas.
 */
import { normalize } from "./knowledge";

type Hint = { label: string; in: RegExp; catalog: RegExp[] };

const HINTS: Hint[] = [
  {
    label: "Incline DB bench press",
    in: /incline db bench press|press inclinado con mancuernas/,
    catalog: [
      /^press inclinado con mancuernas$/,
      /press inclinado con mancuernas/,
    ],
  },
  {
    label: "Incline chest press machine",
    in: /incline chest press machine/,
    catalog: [/press inclinado en maquina/, /press inclinado en smith/],
  },
  {
    label: "Chest press machine",
    in: /(^|[^a-z])chest press machine|press de pecho \(maquina/,
    catalog: [/^press de pecho en maquina$/, /press de pecho en maquina/],
  },
  {
    label: "Press plano con mancuernas",
    in: /press plano con mancuernas/,
    catalog: [
      /^press (de banca |plano )?con mancuernas$/,
      /press.*con mancuernas/,
    ],
  },
  {
    label: "DB shrugs",
    in: /db shrugs/,
    catalog: [/encogimiento de hombros con mancuernas/, /encogimiento/],
  },
  {
    label: "Cable lat pulldown",
    in: /lat pulldown|jalon o remo/,
    catalog: [/^jalon al pecho$/, /jalon al pecho/],
  },
  {
    label: "T-bar row",
    in: /t-bar row/,
    catalog: [/barra en t/, /landmine/, /^remo con barra$/],
  },
  {
    label: "Unilateral cable row",
    in: /unilateral cable row|remo con mancuerna a una mano/,
    catalog: [/remo sentado a una mano en polea/, /remo.*una mano/],
  },
  {
    label: "Seated cable row",
    in: /seated cable row/,
    catalog: [/^remo sentado en polea$/, /remo.*polea/],
  },
  {
    label: "Cable lateral raises",
    in: /lateral raises|elevaciones laterales/,
    catalog: [
      /elevacion lateral en polea/,
      /elevacion lateral en maquina/,
      /^elevaciones laterales$/,
      /elevacion lateral/,
    ],
  },
  {
    label: "Cross cable reverse fly",
    in: /reverse fly/,
    catalog: [
      /aperturas inversas con poleas cruzadas/,
      /aperturas invertidas en maquina/,
      /deltoide posterior/,
      /aperturas invertidas/,
    ],
  },
  {
    label: "Behind-the-neck press",
    in: /behind-the-neck press|press de hombro/,
    catalog: [
      /detras de la nuca/,
      /press de hombro en maquina/,
      /press militar sentado/,
      /press militar/,
    ],
  },
  {
    label: "Preacher curl",
    in: /preacher curl/,
    catalog: [/curl predicador en maquina/, /curl predicador/],
  },
  {
    label: "Cable hammer curl",
    in: /hammer curl|curl martillo/,
    catalog: [/curl martillo en polea/, /^curl martillo$/, /curl martillo/],
  },
  {
    label: "Reverse curl",
    in: /reverse curl/,
    catalog: [/curl inverso en polea/, /curl inverso/],
  },
  {
    label: "Cable curl o bayesian",
    in: /cable curl|bayesian|curl inclinado/,
    catalog: [/curl bayesiano/, /^curl en polea$/, /curl inclinado/],
  },
  {
    label: "Cross cable pushdown",
    in: /cross cable pushdown/,
    catalog: [/pushdown cruzado en polea/, /extension de triceps en polea/],
  },
  {
    label: "Cable rope pushdown",
    in: /pushdown/,
    catalog: [
      /extension de triceps en polea con cuerda/,
      /^extension de triceps en polea$/,
    ],
  },
  {
    label: "Katana extensions",
    in: /katana|extension de triceps sobre la cabeza/,
    catalog: [
      /extension katana en polea/,
      /sobre la cabeza/,
      /extension de triceps.*polea/,
    ],
  },
  {
    label: "Close-grip press o dips",
    in: /close-grip press|dips/,
    catalog: [
      /press de banca con agarre cerrado/,
      /fondos en paralelas para triceps/,
      /fondos/,
    ],
  },
  {
    label: "Cable fly",
    in: /cable fly/,
    catalog: [/^cruce de poleas$/, /aperturas en polea/],
  },
  {
    label: "Squat machine",
    in: /squat machine|sentadilla o prensa/,
    catalog: [
      /^sentadilla hack$/,
      /sentadilla pendulo/,
      /sentadilla en smith/,
      /sentadilla acostado en maquina/,
    ],
  },
  {
    label: "Leg press",
    in: /leg press|sentadilla o prensa/,
    catalog: [/^prensa de pierna$/, /^prensa de piernas$/],
  },
  {
    label: "Leg extension",
    in: /leg extension/,
    catalog: [/extension de piernas en maquina/, /extension de pierna/],
  },
  {
    label: "Seated leg curl",
    in: /seated leg curl|curl femoral/,
    catalog: [/^curl femoral sentado$/, /^curl femoral$/, /curl femoral/],
  },
  {
    label: "DB RDL",
    in: /db rdl|peso muerto rumano/,
    catalog: [/peso muerto rumano con mancuernas/, /^peso muerto rumano$/],
  },
  {
    label: "Hip thrust",
    in: /hip thrust/,
    catalog: [/^hip thrust$/, /hip thrust/],
  },
  {
    label: "Bulgarian split squat o walking lunge",
    in: /bulgarian|walking lunge|bulgara|goblet/,
    catalog: [
      /sentadilla bulgara/,
      /goblet/,
      /zancadas con mancuernas/,
      /zancada/,
    ],
  },
  {
    label: "Adduction machine",
    in: /adduction machine/,
    catalog: [/aductores en maquina/, /aduccion/],
  },
  {
    label: "Calves machine",
    in: /calves machine|pantorrilla/,
    catalog: [
      /elevacion de talones de pie en maquina/,
      /elevacion de talones sentado/,
      /prensa de pantorrillas/,
      /elevacion de talones/,
    ],
  },
  {
    label: "Decline ab crunch",
    in: /decline ab crunch/,
    catalog: [/crunch declinado/, /banco declinado/],
  },
  {
    label: "Cable crunch",
    in: /cable crunch/,
    catalog: [/crunch con cuerda en polea/, /crunch en polea/],
  },
];

export type HintCandidate = { id: string; name: string };

/**
 * Para cada ejercicio que nombra la plantilla, hasta `perExercise` opciones
 * del catálogo, de la más a la menos parecida. Sólo entre los ejercicios que
 * se le pasan (ya filtrados por equipo y nivel).
 */
export function matchTemplateExercises<T extends HintCandidate>(
  templateText: string,
  catalog: readonly T[],
  perExercise = 3,
): { label: string; options: T[] }[] {
  const text = normalize(templateText);
  const named = catalog.map((c) => ({ c, n: normalize(c.name) }));
  return HINTS.filter((hint) => hint.in.test(text)).flatMap((hint) => {
    const options: T[] = [];
    for (const pattern of hint.catalog) {
      const hits = named
        .filter(({ c, n }) => pattern.test(n) && !options.includes(c))
        .sort((a, b) => a.n.length - b.n.length)
        .map(({ c }) => c);
      options.push(...hits.slice(0, perExercise - options.length));
      if (options.length >= perExercise) break;
    }
    return options.length ? [{ label: hint.label, options }] : [];
  });
}
