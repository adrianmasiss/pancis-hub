/**
 * El pedido de rutina que manda el cuestionario. La rutina la arma el motor
 * del Método AMS (`method/lib/routine-engine.ts`); la IA solo redacta
 * (`routine-writing.ts`).
 */
import { z } from "zod";
import reglas from "@/features/method/reglas.json";
import { GRUPOS_MUSCULARES } from "./library-groups";

export const OBJETIVOS = [
  { id: "hipertrofia", label: "Ganar músculo", short: "Músculo" },
  { id: "fuerza", label: "Ganar fuerza", short: "Fuerza" },
  { id: "recomposicion", label: "Recomposición", short: "Recomposición" },
  { id: "resistencia", label: "Resistencia", short: "Resistencia" },
] as const;

export const NIVELES = [
  { id: "principiante", label: "Principiante" },
  { id: "intermedio", label: "Intermedio" },
  { id: "avanzado", label: "Avanzado" },
] as const;

/** Equipo del cuestionario → valores del catálogo. */
export const EQUIPOS = [
  {
    id: "gimnasio",
    label: "Gimnasio completo",
    catalogo: [
      "barra",
      "mancuernas",
      "polea",
      "maquina",
      "kettlebell",
      "banda",
      "balon",
      "cuerda",
      "rueda",
      "rodillo",
    ],
  },
  { id: "mancuernas", label: "Mancuernas", catalogo: ["mancuernas"] },
  { id: "barra", label: "Barra y discos", catalogo: ["barra"] },
  {
    id: "maquinas",
    label: "Máquinas y poleas",
    catalogo: ["maquina", "polea"],
  },
  { id: "kettlebell", label: "Kettlebell", catalogo: ["kettlebell"] },
  { id: "bandas", label: "Bandas", catalogo: ["banda"] },
] as const;

export const questionnaireSchema = z.object({
  /** Nombre que el usuario le pone; vacío, lo propone la IA. */
  name: z.string().trim().max(80).optional(),
  /**
   * Ya no se pregunta: el Método AMS entrena igual (hipertrofia, cerca del
   * fallo) en cualquier fase. Se conserva por compatibilidad con rutinas
   * guardadas y clientes viejos.
   */
  goal: z
    .enum(["hipertrofia", "fuerza", "recomposicion", "resistencia"])
    .default("hipertrofia"),
  /** 2 a 5 días de pesas (`dias_pesas_rango`, especificación §5.1). */
  daysPerWeek: z
    .number()
    .int()
    .min(reglas.valores.dias_pesas_rango[0]!)
    .max(reglas.valores.dias_pesas_rango[1]!),
  sessionMinutes: z.number().int().min(30).max(90).default(60),
  sport: z.enum(["ninguno", "cardio", "deporte", "correr"]).default("ninguno"),
  lagging: z
    .enum(["ninguno", "brazos", "torso_v", "pierna_gluteo"])
    .default("ninguno"),
  level: z.enum(["principiante", "intermedio", "avanzado"]),
  equipment: z
    .array(
      z.enum([
        "gimnasio",
        "mancuernas",
        "barra",
        "maquinas",
        "kettlebell",
        "bandas",
      ]),
    )
    .max(6),
  limitations: z.string().trim().max(300).default(""),
  /**
   * «Notas para la IA» del último paso. Se guardan en el perfil (las usa
   * también el copiloto); sin ellas se usan las ya guardadas.
   */
  notes: z.string().max(2000).optional(),
  emphasis: z
    .array(z.enum(GRUPOS_MUSCULARES.map((g) => g.id) as [string, ...string[]]))
    .max(4),
});

export type Questionnaire = z.infer<typeof questionnaireSchema>;
/** Lo que manda la interfaz: los campos con valor por defecto son opcionales. */
export type QuestionnaireInput = z.input<typeof questionnaireSchema>;
