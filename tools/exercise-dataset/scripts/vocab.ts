/**
 * Vocabulario normalizado de equipo y músculos para unir las dos fuentes.
 *
 * - yuhonas/free-exercise-db usa 17 músculos y 12 equipos.
 * - hasaneyldrm/exercises-dataset (formato ExerciseDB) usa «target» con 19
 *   valores, ~40 músculos secundarios y 28 equipos.
 *
 * La regla: si un término equivale a uno de yuhonas, se lleva a ese
 * («delts» → «shoulders», «pectorals» → «chest»). Si es más específico y
 * yuhonas no lo tiene («brachialis», «rear deltoids»), se conserva con un
 * nombre único en vez de perder el dato. Todo en inglés y en minúsculas.
 */

/** Músculo de cualquier fuente → nombre normalizado. */
export const MUSCLES: Record<string, string> = {
  // abdomen
  abdominals: "abdominals",
  abs: "abdominals",
  "lower abs": "abdominals",
  core: "core",
  obliques: "obliques",
  "hip flexors": "hip flexors",
  // pecho
  chest: "chest",
  pectorals: "chest",
  "upper chest": "chest",
  "serratus anterior": "serratus anterior",
  // hombros
  shoulders: "shoulders",
  delts: "shoulders",
  deltoids: "shoulders",
  "rear deltoids": "rear deltoids",
  "rotator cuff": "rotator cuff",
  // espalda
  lats: "lats",
  "latissimus dorsi": "lats",
  "middle back": "middle back",
  "upper back": "middle back",
  rhomboids: "rhomboids",
  back: "back",
  traps: "traps",
  trapezius: "traps",
  "lower back": "lower back",
  spine: "lower back",
  // brazos
  biceps: "biceps",
  brachialis: "brachialis",
  triceps: "triceps",
  forearms: "forearms",
  "wrist flexors": "forearms",
  "wrist extensors": "forearms",
  wrists: "forearms",
  hands: "forearms",
  "grip muscles": "forearms",
  // piernas
  quadriceps: "quadriceps",
  quads: "quadriceps",
  hamstrings: "hamstrings",
  glutes: "glutes",
  adductors: "adductors",
  "inner thighs": "adductors",
  groin: "adductors",
  abductors: "abductors",
  calves: "calves",
  soleus: "calves",
  ankles: "ankles",
  "ankle stabilizers": "ankles",
  feet: "ankles",
  shins: "shins",
  // otros
  neck: "neck",
  sternocleidomastoid: "neck",
  "levator scapulae": "neck",
  "cardiovascular system": "cardiovascular system",
};

/** Equipo de cualquier fuente → nombre normalizado. */
export const EQUIPMENT: Record<string, string> = {
  barbell: "barbell",
  "olympic barbell": "barbell",
  "trap bar": "trap bar",
  "ez barbell": "ez bar",
  "e-z curl bar": "ez bar",
  dumbbell: "dumbbell",
  cable: "cable",
  rope: "cable",
  machine: "machine",
  "leverage machine": "machine",
  "sled machine": "sled machine",
  "smith machine": "smith machine",
  kettlebell: "kettlebell",
  kettlebells: "kettlebell",
  band: "band",
  bands: "band",
  "resistance band": "band",
  "body weight": "body weight",
  "body only": "body weight",
  weighted: "weighted",
  assisted: "assisted",
  "medicine ball": "medicine ball",
  "stability ball": "exercise ball",
  "exercise ball": "exercise ball",
  "bosu ball": "bosu ball",
  roller: "foam roll",
  "foam roll": "foam roll",
  "wheel roller": "ab wheel",
  "upper body ergometer": "cardio machine",
  "skierg machine": "cardio machine",
  "stationary bike": "cardio machine",
  "elliptical machine": "cardio machine",
  "stepmill machine": "cardio machine",
  hammer: "other",
  tire: "other",
  other: "other",
};

/**
 * Familias para decidir si dos ejercicios pueden ser el mismo: yuhonas llama
 * «machine» a todo (Smith, prensa de trineo, palanca), y «weighted» o
 * «assisted» de ExerciseDB son variantes de peso corporal.
 */
export const EQUIPMENT_FAMILY: Record<string, string> = {
  "smith machine": "machine",
  "sled machine": "machine",
  weighted: "body weight",
  assisted: "body weight",
  "trap bar": "barbell",
  "ez bar": "barbell",
};

/** Equipo que no dice nada (se puede emparejar con cualquiera). */
export const EQUIPMENT_UNKNOWN = new Set(["other"]);

/**
 * Sinónimos dentro de los NOMBRES, sólo para emparejar (no cambian el nombre
 * que se guarda). Se aplican a palabras sueltas o pares, después de quitar
 * puntuación.
 */
export const NAME_SYNONYMS: [RegExp, string][] = [
  [/\bdb\b/g, "dumbbell"],
  [/\bbb\b/g, "barbell"],
  [/\bkb\b/g, "kettlebell"],
  [/\be ?z (curl )?bar(bell)?\b/g, "ezbar"],
  [/\bez (curl )?bar(bell)?\b/g, "ezbar"],
  [/\bpulley\b/g, "cable"],
  [/\bsmith machine\b/g, "smith"],
  [/\blever(age)?\b/g, "machine"],
  [/\bbody ?weight\b|\bbody only\b/g, "bodyweight"],
  [/\bstability ball\b|\bswiss ball\b|\bexercise ball\b/g, "ball"],
  [/\bpull ?ups?\b/g, "pullup"],
  [/\bchin ?ups?\b/g, "chinup"],
  [/\bpush ?ups?\b/g, "pushup"],
  [/\bsit ?ups?\b/g, "situp"],
  [/\bstep ?ups?\b/g, "stepup"],
  [/\bpush ?downs?\b/g, "pushdown"],
  [/\bpull ?downs?\b/g, "pulldown"],
  [/\bdead ?lifts?\b/g, "deadlift"],
  [/\bromanian deadlift\b/g, "rdl"],
  [/\bflyes\b|\bflys\b/g, "fly"],
  [/\bv\.? ?2\b/g, ""],
  [/\bmale\b|\bfemale\b/g, ""],
];

/** Palabras que no distinguen un ejercicio de otro. */
export const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "the",
  "with",
  "on",
  "of",
  "to",
  "in",
  "for",
  "using",
  // «wide-grip bench press» y «wide bench press» son el mismo ejercicio.
  "grip",
]);

/** Palabras que terminan en «s» y no son plurales. */
export const NO_SINGULAR = new Set([
  "press",
  "abs",
  "biceps",
  "triceps",
  "cross",
  "across",
  "glutes",
  "lats",
  "delts",
  "quads",
  "plus",
  "bus",
  "chess",
]);
