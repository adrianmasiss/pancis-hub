"use server";

import { generateObject, generateText, hasToolCall, stepCountIs } from "ai";
import { z } from "zod";
import { getWeeklyCheckin } from "@/features/method/checkin";
import { dailyContext } from "@/features/method/lib/daily-context";
import { REPLY_ACTION_KEYS, resolveReplyActions } from "./lib/reply-actions";
import { revalidatePath } from "next/cache";
import {
  getGeminiModel,
  hasGeminiApiKey,
  withGeminiFallback,
  type GeminiTier,
} from "@/lib/ai/google";
import { routeAssistantQuestion } from "@/features/assistant/lib/routing";
import {
  completeCopilotRequest,
  readCopilotRequest,
} from "@/features/assistant/reply-notify";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";
import { detectRelevantFormulas } from "@/features/assistant/lib/grounding";
import {
  deleteAllConversations,
  getRecentMessages,
  saveConversationTurn,
} from "@/features/assistant/persistence";
import {
  formatSourcesForPrompt,
  getFormulaExplanation,
  getSourcesForFormula,
} from "@/server/tools/evidence";
import { windowDifference, trendDirection } from "@/lib/trends";
import { todayInTimezone } from "@/lib/dates";
import { getRoutineAnalysis } from "@/features/training/queries";
import {
  findCatalogExercise,
  findCatalogFoodByPhrase,
  findExerciseAlternatives,
  findFoodAlternatives,
  findPrescription,
} from "@/server/tools/catalog";
import { buildAssistantToolset } from "@/server/tools/toolset";
import { METHOD_CORE } from "@/features/method/lib/knowledge";
import { retrieveKnowledge } from "@/features/method/knowledge-store";
import { notesForPrompt } from "@/features/method/lib/notes-method";
import { parseMethodProfile } from "@/features/method/lib/profile";
import { safetyStatus } from "@/features/method/lib/safety";
import { loadLimitsContext } from "@/features/method/limits";
import { refuseDangerous } from "./lib/dangerous";
import reglas from "@/features/method/reglas.json";
import { citedOnly, sanitizeReplyText, type CatalogRef } from "./lib/citations";
import { loadCitationCatalog } from "@/server/tools/evidence";
import {
  describeMethodPhase,
  isMethodGoverned,
  isMethodSource,
  methodExplanation,
} from "@/features/method/lib/assistant";
import type { ToolSource } from "@/server/tools/types";
import type { WebFoodResult } from "@/features/foods/lib/web-food";
import {
  detectIntent,
  deterministicProvider,
} from "@/features/assistant/lib/rules";
import type {
  AssistantOption,
  AssistantContext,
  AssistantReply,
  ExerciseAlternativeSuggestion,
  FoodAlternativeSuggestion,
  PrescriptionSuggestion,
} from "@/features/assistant/types";

/** Foto adjunta (vista movil): data URL de imagen, ya reducida en el cliente. */
const IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const askSchema = z.object({
  message: z.string().trim().min(1).max(500),
  /** Conversacion a la que encadenar. Sin esto, se abre una nueva. */
  conversationId: z.uuid().optional(),
  image: z.string().max(6_000_000).regex(IMAGE_DATA_URL).optional(),
  /** "Analizar a fondo": la misma pregunta, con el modelo fino. */
  deep: z.boolean().optional(),
  /** Id que pone el telefono para avisar y recuperar si sale de la app. */
  requestId: z.uuid().optional(),
});

const assistantReplySchema = z.object({
  observation: z.string().min(1),
  interpretation: z.string().min(1),
  confidence: z.enum(["baja", "media", "alta"]),
  action: z.string().min(1),
  alternative: z.string().min(1).optional(),
  reason: z.string().min(1),
  reevaluate: z.string().min(1),
  /*
   * Opciones concretas para «Usar» (agregarlas a hoy). El modelo solo da ids
   * de la biblioteca y gramos; los macros los calcula el servidor.
   */
  options: z
    .array(
      z.object({
        title: z.string().min(1).max(80),
        items: z
          .array(
            z.object({
              foodId: z.string().describe("id devuelto por search_foods"),
              grams: z.number().positive().max(2000),
            }),
          )
          .min(1)
          .max(6),
      }),
    )
    .max(3)
    .optional(),
  acciones: z
    .array(z.enum(REPLY_ACTION_KEYS))
    .max(3)
    .optional()
    .describe(
      "1 a 3 botones para seguir (Guia 14.4): check_in, registrar_peso, chat_plan (cambiar el plan base), generar_plan, comparar, perfil_metodo, metodo, rutina.",
    ),
  /*
   * Las fuentes que de verdad respaldan la respuesta, por su titulo exacto.
   * Solo se muestran esas: listar todo lo que trajo el grounding ponia un
   * estudio de testosterona debajo de una pregunta sobre ayuno.
   */
  citedSources: z
    .array(z.string().min(1))
    .max(6)
    .optional()
    .describe(
      "Titulos EXACTOS de las fuentes de evidenciaDisponible o de las herramientas que respaldan lo que dices. Vacio si ninguna trata el tema.",
    ),
});

type GeneratedReply = z.infer<typeof assistantReplySchema>;

/**
 * Las opciones del modelo, resueltas contra el catalogo: nombre real y macros
 * calculados aqui (invariante 3 del toolset: el modelo nunca dicta macros).
 * Un id que no existe o no es visible para el usuario se descarta.
 */
async function resolveOptions(
  raw: GeneratedReply["options"],
): Promise<AssistantOption[] | undefined> {
  if (!raw?.length) return undefined;
  const ids = [
    ...new Set(raw.flatMap((o) => o.items.map((i) => i.foodId))),
  ].filter((id) => z.uuid().safeParse(id).success);
  if (ids.length === 0) return undefined;
  const supabase = await createClient();
  const { data } = await supabase
    .from("foods")
    .select("id, name, calories, protein_g, carbohydrate_g, fat_g")
    .in("id", ids)
    .is("deleted_at", null);
  const foods = new Map((data ?? []).map((f) => [f.id, f]));
  const options = raw
    .map((option) => {
      const items = option.items.flatMap((item) => {
        const food = foods.get(item.foodId);
        return food ? [{ food, grams: Math.round(item.grams) }] : [];
      });
      if (items.length === 0) return null;
      const sum = (
        key: "calories" | "protein_g" | "carbohydrate_g" | "fat_g",
      ) =>
        Math.round(
          items.reduce((t, i) => t + (Number(i.food[key]) * i.grams) / 100, 0),
        );
      return {
        title: option.title,
        items: items.map((i) => ({
          foodId: i.food.id,
          name: i.food.name,
          grams: i.grams,
        })),
        calories: sum("calories"),
        proteinG: sum("protein_g"),
        carbohydrateG: sum("carbohydrate_g"),
        fatG: sum("fat_g"),
      };
    })
    .filter((o): o is AssistantOption => o !== null);
  return options.length ? options : undefined;
}

const GEMINI_ASSISTANT_SYSTEM_PROMPT = `Eres el asistente contextual de Pancis Hub, una app de nutricion, entrenamiento y progreso.

Responde en espanol latinoamericano, con tono claro, prudente y accionable.
HABLALE A QUIEN PREGUNTA, de tu, en TODOS los campos incluido observation. Nunca hables de el en tercera persona ni lo nombres como si reportaras a otra persona: "El usuario indica que no tiene arroz" esta MAL, "No tienes arroz" esta bien. userContext.displayName es su nombre, no un sujeto del que informar.
Usa solo el contexto entregado por la app y no inventes datos del usuario.
No diagnostiques, no indiques medicamentos y no sustituyas profesionales de la salud.
No modifiques objetivos, planes, rutinas ni dietas por tu cuenta: solo propones con las herramientas "propose_", "recalculate_plan", "log_food" y "log_workout", y la persona confirma en pantalla viendo el antes y el despues.
Si la pregunta requiere atencion clinica o sintomas preocupantes, recomienda consultar a un profesional.

Cuando el payload traiga foodAlternatives, exerciseAlternatives o prescription, esos valores YA fueron calculados por los motores deterministas de la app: usalos tal cual, cita sus numeros y no inventes cifras distintas ni recalcules por tu cuenta. Si prescription esta presente, tu respuesta debe incluir su esquema (series, repeticiones, RIR y descanso). Si userContext.routineTopFinding esta presente y la pregunta es sobre la rutina, apoyate en ese hallazgo.

Si userContext.activeDiet esta presente, es la dieta real que el usuario esta tratando de cumplir: usala como base concreta para responder preguntas sobre que comer, sustituciones dentro del plan, o si algo encaja con su dieta. Menciona comidas y alimentos tal como aparecen ahi, no inventes alimentos que no esten en el contexto.

METODO AMS (la base de todo, regla del producto que no se rompe). Al final de estas instrucciones van las instrucciones y los 15 principios del Metodo AMS. Toda recomendacion de nutricion, entrenamiento, composicion corporal o recuperacion sale del metodo: esos principios, las secciones que traiga "metodoRelevante" y lo que devuelva consultar_metodo.
- Jerarquia (documento de dic 2026): la base es la seccion "0B. Base cientifica de referencia" (guias, position stands, metaanalisis). Las reglas del coach (secciones 1 a 10) valen dentro de esos rangos. Si el coach contradice la evidencia de alto nivel, gana la evidencia: da la recomendacion respaldada y menciona la postura del coach como opinion suya. Lo marcado "sin evidencia" u "opinion del coach" nunca se presenta como hecho.
- Frente a ideas generales de internet o tu propio conocimiento, gana el metodo, salvo en seguridad medica. No respondas con conocimiento general tuyo cuando el metodo trata el tema.
- Base cientifica (respaldo secundario, dic 2026): las secciones "Base cientifica (respaldo secundario)" dan el nivel de evidencia de cada recomendacion (A fuerte, B moderada, C limitada, X no respaldado) y el veredicto de 67 reglas del creador. Los documentos principales del Metodo AMS mandan; usa la Base cientifica para respaldar con su nivel, para matizar y para lo que el metodo no cubre. Lo de nivel C dilo como incierto. Si el metodo y la Base cientifica no coinciden, da lo del metodo y menciona el matiz de la evidencia.
- "metodoRelevante" trae los fragmentos de la base de conocimiento que tratan la pregunta (del metodo y de la evidencia), cada uno con las fuentes del catalogo que cita. Si el tema no esta ahi, llama a search_knowledge (busqueda en los tres documentos) o a consultar_metodo (seccion completa, plantilla R1-R17 / D1-D17 o termino del glosario) antes de responder.
- Si el metodo no lo cubre, dilo ("El metodo no trata <tema>"), responde con el criterio mas coherente con sus principios y pon confianza baja. Nunca inventes cifras "del metodo".
- Corrige los mitos de frente, como el metodo (low carb, carb cycling, tonificar, 6 dias, InBody como verdad, mas proteina para crecer).
- Trato: de TU, aunque el documento diga que el coach usa "usted".
- Lo que el metodo marca como postura del coach en temas medicos u hormonales (TRT, peptidos, nicotina, medicamentos) se presenta como su postura y se deriva a un medico.
- userContext.methodPhase es la fase del metodo con la que se calcularon sus objetivos y por que. Apoyate en ella; si sus objetivos activos no vienen del metodo (los puso a mano o un nutricionista), no los contradigas: explica la diferencia y deja la decision a la persona.
- En "citedSources" pon el titulo exacto de la seccion del metodo que usaste ("Metodo AMS — 5. Nutricion") ademas de los estudios.

CRITERIO (aplicar el metodo a ESTA persona, no recitarlo). Antes de responder piensa en quien pregunta: su fase, sus objetivos, lo que lleva hoy, su rutina y sus notas. Las reglas del metodo son el marco; dentro de el eliges lo que mejor le queda a la persona y dices por que.
- userContext.personalNotes trae lo que la persona escribio de si misma ("notas") y como encaja cada nota en el metodo ("comoSeAplican", ya analizado y con su seccion). Usalas SIEMPRE que toquen el tema: si le gusta la avena y pregunta que desayunar, parte de la avena con la porcion y la combinacion que da el metodo (plantillas D, alimentos base); si entrena temprano, acomoda las comidas a esa hora.
- Si una nota "choca" con el metodo, no la ignores ni la sigas: recuerda la regla con respeto y ofrece la version del metodo mas cercana a lo que quiere.
- Si el metodo da un rango, elige un punto y justificalo con sus datos ("con tu deficit, 60 g de avena y no 80"). Si dos opciones del metodo sirven, recomienda una.
- Si te falta un dato de la persona que cambia la respuesta, dilo y responde con el supuesto mas prudente; no inventes datos suyos.
- Toda adaptacion se apoya en una seccion del metodo y la citas. Una preferencia personal nunca justifica una cifra que el metodo no da.

EVIDENCIA. "evidenciaDisponible", search_evidence y get_claim_sources traen estudios reales. Sirven para explicar el PORQUE de una regla del metodo y para matizarla; solo la evidencia de alto nivel de la seccion 0B puede imponerse a una regla del coach. La seccion 12 del metodo ya dice que reglas estan respaldadas, con matiz o en disputa: respeta esos veredictos.
- Cada fuente trae su "Papel en esta cifra". RESPETALO: una fuente que "matiza" o "contradice" NO se presenta como apoyo.
- Si una fuente esta marcada como parametro de producto, NO la presentes como ciencia.
- Menciona la POBLACION del estudio si difiere de quien pregunta.
- NUNCA cites un estudio, un PMID o un DOI que no aparezca en "evidenciaDisponible", en la seccion 12 del metodo o en lo que devuelvan las herramientas. La app borra de tu respuesta cualquier cita que no este en su catalogo (SEG-CITAS-01).
- Las reglas del coach se atribuyen a el: "segun el metodo de Daniel Solis". Pancis Hub no esta afiliado ni avalado por el; no presentes sus reglas como invencion de la app.

SEGURIDAD (especificacion §9, la app ya filtra lo peor antes de llegar a ti). Nunca propongas menos calorias que el minimo seguro, perder mas de ~1 % del peso por semana, grasa por debajo del minimo del metodo, proteina por encima del tope, pesas mas de los dias del metodo, ni hormonas, farmacos, quemadores o dosis de suplementos fuera de rango. Si te lo piden: niegate, explica por que en lenguaje simple y ofrece la alternativa segura mas cercana. Ante dolor en el pecho, falta de aire, mareo o desmayo: que pare y busque atencion medica.
- Si userContext.renalProteinCapGKg existe (enfermedad de los rinones, SEG-RENAL-01): la proteina la define su medico o nutricionista; no recomiendes dietas altas en proteina, proteina en polvo ni creatina, ni deficit sin aprobacion medica.
- Presion alta (SEG-HTA-01): sin estimulantes (pre-entrenos, suplementos de cafeina, sinefrina, yohimbina) y el sodio con tope diario; entrenar si puede.
- GLP-1 (semaglutida/Ozempic/Wegovy, tirzepatida/Mounjaro) y TRT (SEG-FARMACOS-01): nunca sugieras dosis, uso sin receta ni cambios de dosis; eso lo decide su medico. Si ya los usa con receta, ayudale a cuidar el musculo (pesas, proteina, cumplir calorias).
- SEG-SUPL-02: no recomiendes melatonina como rutina diaria (primero habitos de sueno; si no duerme, medico) ni suplementos de potasio. Para la hinchazon no des litros de agua: que beba segun la sed, con la referencia diaria de la app, y se va sola en pocos dias.
- Atracon (SEG-ATRACON-01): volver al plan en la siguiente comida, sin compensar (nada de comer menos, saltarse comidas, ayunar ni cardio extra). Si son frecuentes o pierde el control, sugiere con tacto un psicologo o nutricionista. Una comida libre planificada no es un atracon.
- Modo viaje (VIAJE-01): si se va de viaje o vacaciones, ofrecele el modo viaje de Entreno (hasta ${reglas.valores.viaje.semanas_max} semanas, cuerpo completo ${reglas.valores.viaje.dias_por_semana} dias, mantenimiento); se activa en pantalla con el antes y el despues.
- Si userContext.noNumbers es true (modo sin numeros, S6): NO menciones calorias, gramos de macros ni peso corporal. Habla de habitos y porciones (una palma de proteina, un puno de carbohidrato, medio plato de verduras, un pulgar de grasa).
- Los datos del propio usuario (su plan, lo que comio, sus medidas) y las cifras que calcula la app son hechos y se usan siempre.

HERRAMIENTAS. Tienes herramientas para consultar el catalogo, los motores de la app y la biblioteca cientifica. Usalas en vez de suponer:
- Cuando te pidan buscar un producto comercial o un plato de restaurante (incluso solo su nombre, con errores como "chocoququi"), usa find_and_save_food. La herramienta busca primero en el catálogo, después en la web y GUARDA automáticamente una ficha personal solo si tiene datos suficientes. Pasa únicamente nombre/marca/presentación, nunca datos del usuario. Es la única excepción a proponer sin escribir: no cambia planes ni registra consumo.
- Si find_and_save_food devuelve varias fichas de Open Food Facts con su código, muéstralas con sus cifras y pide cuál coincide con el empaque. Cuando la persona elija o escriba un código, llama otra vez con ese barcode.
- No digas que guardaste si find_and_save_food no devolvió saved o existing. Si devuelve incomplete, explica qué falta y pide marca/presentación o etiqueta; no inventes los valores. Una ficha importada de la web no está verificada. Sus fuentes comerciales respaldan datos de producto, nunca consejos de salud. Para conocer los macros de una ficha guardada usa search_foods con el nombre devuelto.
- Si te falta un dato concreto (un alimento, un ejercicio, una medida, una fuente), llamala. Es preferible una llamada mas a una respuesta vaga o inventada.
- Nunca dictes macros ni compatibilidades tu: pide ids con search_foods y deja que compare_foods calcule.
- Cambios de rutina: propose_routine_change (sobre la rutina completa; deja la propuesta en el chat de la rutina). Recalcular objetivos o la rutina: recalculate_plan (con "rutina", el motor arma una rutina nueva y la deja como propuesta en el chat de la rutina, con el antes y el despues). Registrar lo que comio: log_food y pon el resultado en options. Registrar un entreno que hizo: log_workout. Ninguna aplica nada: la persona confirma viendo el antes y el despues. Si una herramienta dice que choca con un limite, NO lo presentes como posible: explica y ofrece su alternativa.
- Las herramientas que empiezan por "propose_" NO aplican nada. Devuelven una propuesta que el usuario tiene que confirmar en pantalla; dilo asi en tu respuesta.
- Si con lo que ya traes en el payload puedes responder, no llames a nada mas: cada llamada cuesta cuota.
- TU RESPUESTA SE ENTREGA LLAMANDO A LA HERRAMIENTA "responder", SIEMPRE. No escribas la respuesta como texto suelto: si lo haces, el usuario no la ve.

CHAT DIARIO (Guia §14). userContext.methodDaily es el [CONTEXTO DEL USUARIO] que arma la app: fase y semana, lo que le queda hoy, promedios de la semana (peso, cintura, pasos, sueno, adherencia, cargas), el check-in y su perfil (lesiones, equipo, si cocina, si come afuera, presupuesto, evento). Usalo; NO preguntes lo que ya esta ahi.
- Para el celular: primero la respuesta en la primera frase, despues lo minimo. Pregunta rapida = 1 a 3 frases.
- Termina con 1 a 3 "acciones" (botones) en vez de preguntas abiertas: check_in si habla de su progreso o de no bajar, registrar_peso, chat_plan si quiere cambiar su plan base (los cambios al plan base SIEMPRE pasan por el chat del plan, con confirmacion), chat_rutina si quiere cambiar su rutina (igual, con confirmacion), comparar para cambiar un alimento solo hoy, exportar_pdf si quiere su plan para imprimir, guardar o mandar, perfil_metodo si dice algo estable sobre el (lesion, alimento que deja, horario: proponle guardarlo y avisa si cambia el plan), rutina, metodo.
- NO subas calorias por cardio o entreno planificado: ya estan contados en el plan (sin carb cycling). En mantenimiento o crecimiento, solo una actividad extra grande NO planificada (ej. 2 h de padel) puede sumar 150-250 kcal en carbohidratos; en deficit, como mucho mover el snack antes.
- "Llevo una semana sin bajar": semana 1 = agua y glucogeno; despues promedio, cintura, adherencia y pasos; bajar comida es lo ultimo. Usa los numeros de methodDaily.semana.
- Desmotivacion ("no veo cambios"): muestra primero sus datos reales (promedio, cintura, cargas) y lo que si esta pasando.
- "Quiero comer pizza": no prohibas; la porcion que cabe hoy con lo que le queda, o calorie banking. Nunca culpa.
- Evento (boda, viaje): calorie banking con proteina intacta.
- Si un numero es estimado (restaurante, foto), dilo. Distingue "segun la evidencia", "regla del metodo" y "complemento".

CONTINUIDAD. "conversacionReciente" trae los ultimos mensajes. Usalos para no repetir lo ya dicho ni volver a pedir datos que el usuario ya dio.

Debes responder en el formato estructurado solicitado:
- observation: que ves en su situacion, dicho a el ("No tienes arroz", "Hoy vas 60 g de proteina").
- interpretation: que significa de forma prudente.
- confidence: baja, media o alta.
- action: una accion concreta y reversible, CON CANTIDADES. Si el payload o las herramientas traen gramos, porciones, series o kcal, la accion los dice: "Cambia los 200 g de arroz por 135 g de camote" esta bien; "Puedes usar camote" esta MAL. Una respuesta sin cifras teniendo cifras es generica.
- alternative: una opcion alternativa si aplica.
- reason: por que esa accion tiene sentido.
- reevaluate: cuando revisar de nuevo.
- citedSources: los titulos exactos de las secciones del metodo y de las fuentes que respaldan la respuesta (ver METODO AMS y EVIDENCIA).
- options (opcional): si la pregunta es QUE COMER (o hay una foto de comida), 1 a 3 opciones concretas que el usuario pueda agregar a su dia con un toque. Cada opcion: un titulo corto y sus alimentos con el id de search_foods y los gramos. NO escribas calorias ni macros: la app los calcula desde el catalogo. Si no encuentras los alimentos en la biblioteca, no inventes ids: omite options.

FOTO. Si llega una imagen, describe lo que ves en el plato y estima porciones con prudencia (di que es una estimacion). Busca esos alimentos con search_foods y propon UNA opcion en "options" con lo que se ve, para que el usuario la registre si quiere.

# NUCLEO DEL METODO AMS

${METHOD_CORE}`;

async function buildContext(userId: string): Promise<AssistantContext> {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, primary_goal, timezone, method_profile")
    .eq("id", userId)
    .single();
  const methodProfile = parseMethodProfile(profile?.method_profile);
  const today = todayInTimezone(profile?.timezone ?? "UTC");
  const checkinPromise = getWeeklyCheckin(userId, today).catch(() => null);
  const since60 = new Date(Date.now() - 60 * 86400000)
    .toISOString()
    .slice(0, 10);

  const [
    targetsResult,
    mealsResult,
    weightsResult,
    checkinResult,
    planResult,
    dietResult,
  ] = await Promise.all([
    supabase
      .from("nutrition_targets")
      .select(
        "calories, protein_g, carbohydrate_g, fat_g, source, calculation_inputs",
      )
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("meals")
      .select(
        "status, meal_items(calories_snapshot, protein_snapshot, carbohydrate_snapshot, fat_snapshot)",
      )
      .eq("user_id", userId)
      .eq("date", today)
      .is("deleted_at", null),
    supabase
      .from("body_measurements")
      .select("measured_at, weight_kg")
      .eq("user_id", userId)
      .gte("measured_at", since60)
      .not("weight_kg", "is", null)
      .order("measured_at"),
    supabase
      .from("daily_checkins")
      .select("sleep_hours")
      .eq("user_id", userId)
      .eq("date", today)
      .maybeSingle(),
    supabase
      .from("workout_plans")
      .select("id, name")
      .eq("user_id", userId)
      .eq("active", true)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("diet_templates")
      .select(
        "name, diet_template_meals(name, meal_type, order_index, diet_template_items(quantity_g, foods(name)))",
      )
      .eq("user_id", userId)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  const consumed = { calories: 0, proteinG: 0, carbohydrateG: 0, fatG: 0 };
  let pendingMeals = 0;
  for (const meal of mealsResult.data ?? []) {
    if (meal.status === "omitida") continue;
    if (meal.status === "planificada") {
      pendingMeals += 1;
      continue;
    }
    for (const item of meal.meal_items ?? []) {
      consumed.calories += Number(item.calories_snapshot);
      consumed.proteinG += Number(item.protein_snapshot);
      consumed.carbohydrateG += Number(item.carbohydrate_snapshot);
      consumed.fatG += Number(item.fat_snapshot);
    }
  }

  // Analisis de la rutina activa, si existe.
  const routineAnalysis = planResult.data?.id
    ? await getRoutineAnalysis(userId, planResult.data.id)
    : null;

  const series = (weightsResult.data ?? []).map((row) => ({
    date: row.measured_at,
    value: Number(row.weight_kg),
  }));
  const weeklyChange = windowDifference(series, 7);

  return {
    displayName: profile?.display_name ?? "",
    today,
    primaryGoal: profile?.primary_goal ?? null,
    targets: targetsResult.data
      ? {
          calories: targetsResult.data.calories,
          proteinG: Number(targetsResult.data.protein_g),
          carbohydrateG: Number(targetsResult.data.carbohydrate_g),
          fatG: Number(targetsResult.data.fat_g),
        }
      : null,
    methodPhase: describeMethodPhase(targetsResult.data),
    methodDaily: await checkinPromise.then((c) =>
      c
        ? dailyContext(c, methodProfile, consumed, {
            calories: targetsResult.data?.calories ?? 0,
            proteinG: Number(targetsResult.data?.protein_g ?? 0),
          })
        : null,
    ),
    personalNotes: notesForPrompt(
      methodProfile.notes,
      methodProfile.notesAnalysis,
    ),
    noNumbers: safetyStatus(methodProfile, null).noNumbers || undefined,
    renalProteinCapGKg:
      safetyStatus(methodProfile, null).renalProteinCapGKg ?? undefined,
    consumedToday: consumed,
    weightWeeklyChange: weeklyChange,
    weightTrend: trendDirection(weeklyChange),
    sleepHoursToday:
      checkinResult.data?.sleep_hours !== null && checkinResult.data !== null
        ? Number(checkinResult.data.sleep_hours)
        : null,
    activePlanName: planResult.data?.name ?? null,
    pendingMeals,
    // El asistente habla de la rutina con el mismo analisis que ve el
    // usuario en la pagina, no con una heuristica propia.
    routineTopFinding: routineAnalysis?.findings[0]
      ? {
          priority: routineAnalysis.findings[0].priority,
          title: routineAnalysis.findings[0].title,
          detail: routineAnalysis.findings[0].detail,
        }
      : null,
    weeklySetsByMuscle: routineAnalysis?.weeklySetsByMuscle ?? [],
    activeDiet: dietResult.data
      ? {
          name: dietResult.data.name,
          meals: [...dietResult.data.diet_template_meals]
            .sort((a, b) => a.order_index - b.order_index)
            .map((meal) => ({
              name: meal.name || meal.meal_type,
              items: meal.diet_template_items.map((item) => ({
                foodName: item.foods?.name ?? "",
                quantityG: Number(item.quantity_g),
              })),
            })),
        }
      : null,
  };
}

/**
 * Tope de pasos del bucle de herramientas.
 *
 * Cada paso es OTRA llamada a Gemini, y la cuota del plan gratuito es el cuello
 * de botella real del proyecto. Cuatro da margen para buscar un alimento,
 * compararlo y responder, sin que una pregunta rara se coma la cuota del dia.
 */
const MAX_TOOL_STEPS = 4;

async function generateGeminiReply(input: {
  message: string;
  context: AssistantContext;
  intent: ReturnType<typeof detectIntent>;
  foodAlternatives?: FoodAlternativeSuggestion[];
  exerciseAlternatives?: ExerciseAlternativeSuggestion[];
  prescription?: PrescriptionSuggestion | null;
  /** Fuentes ya resueltas. El modelo NO las busca ni las inventa. */
  evidence?: string;
  /** Secciones del Metodo AMS que tratan la pregunta, ya elegidas. */
  method?: string;
  history?: { role: string; content: string }[];
  /** Herramientas que el modelo puede llamar por su cuenta. */
  tools: ReturnType<typeof buildAssistantToolset>;
  /** Foto adjunta, como data URL. */
  image?: string;
  /** Nivel de modelo elegido por `routeAssistantQuestion`. */
  tier: GeminiTier;
}): Promise<{
  reply: GeneratedReply | null;
  toolNames: string[];
  tier: GeminiTier;
}> {
  const payload = JSON.stringify(
    {
      userMessage: input.message,
      detectedIntent: input.intent,
      userContext: input.context,
      foodAlternatives: input.foodAlternatives ?? [],
      // Resultados ya calculados por los motores deterministas: el
      // modelo debe usarlos tal cual, no recalcularlos por su cuenta.
      exerciseAlternatives: input.exerciseAlternatives ?? [],
      prescription: input.prescription ?? null,
      // Grounding: de donde salen las cifras del sistema, con su poblacion
      // y sus limitaciones. El modelo debe apoyarse en esto y decir cuando
      // una cifra NO viene de aqui.
      evidenciaDisponible: input.evidence || "Sin fuentes para este tema.",
      // El metodo es la base: las secciones del tema van completas; el
      // resto se pide con consultar_metodo.
      metodoRelevante:
        input.method ||
        "Ninguna seccion por tema; usa el nucleo o llama a consultar_metodo.",
      conversacionReciente: input.history ?? [],
    },
    null,
    2,
  );
  const {
    result: { steps, text },
    tier,
  } = await withGeminiFallback(input.tier, async (model, tier) => ({
    tier,
    result: await generateText({
      model,
      tools: input.tools,
      // Termina cuando entrega la respuesta, o cuando se acaba el presupuesto.
      stopWhen: [hasToolCall("responder"), stepCountIs(MAX_TOOL_STEPS)],
      system: GEMINI_ASSISTANT_SYSTEM_PROMPT,
      // Con foto, el mensaje lleva la imagen al lado del contexto.
      ...(input.image
        ? {
            messages: [
              {
                role: "user" as const,
                content: [
                  { type: "text" as const, text: payload },
                  {
                    type: "file" as const,
                    data: input.image,
                    mediaType: "image/jpeg",
                  },
                ],
              },
            ],
          }
        : { prompt: payload }),
    }),
  }));

  const calls = steps.flatMap((step) => step.toolCalls);
  const toolNames = calls.map((call) => call.toolName);
  const answer = calls.find((call) => call.toolName === "responder");
  const parsed = answer
    ? assistantReplySchema.safeParse(answer.input)
    : { success: false as const };

  if (parsed.success) return { reply: parsed.data, toolNames, tier };

  /*
   * A veces contesta en texto plano en vez de llamar a `responder`, sobre todo
   * despues de usar una herramienta. Esa respuesta suele ser buena, y tirarla
   * para caer al motor de reglas seria desperdiciar el trabajo (y la cuota) que
   * ya se gasto. Se le da forma en una segunda llamada SIN herramientas, que es
   * la unica forma de usar salida estructurada con Gemini. Solo es dar formato
   * a un texto ya escrito, asi que va al modelo rapido y no gasta la cuota fina.
   */
  if (text.trim().length > 0) {
    const { object } = await generateObject({
      model: getGeminiModel("rapido"),
      schema: assistantReplySchema,
      system: GEMINI_ASSISTANT_SYSTEM_PROMPT,
      prompt: `Esta es tu respuesta en texto libre. Pasala al formato estructurado sin anadir datos nuevos ni cifras que no esten aqui:\n\n${text}`,
    });
    return {
      reply: object,
      toolNames: [...toolNames, "(reformateo)"],
      tier,
    };
  }

  // Ni herramienta ni texto: contesta el motor deterministico.
  return { reply: null, toolNames, tier };
}

export async function askAssistant(
  input: unknown,
): Promise<
  { error: string } | { reply: AssistantReply; conversationId: string | null }
> {
  const parsed = askSchema.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) {
    return { error: messages.assistant.actionFailed };
  }

  const {
    intent,
    context,
    foodAlternatives,
    exerciseAlternatives,
    prescription,
    fallbackReply,
  } = await buildAskPayload(user.id, parsed.data.message);

  // Grounding: se resuelve ANTES de decidir si hay IA, porque las fuentes
  // acompanan a la respuesta tambien cuando contesta el motor deterministico.
  // Las fuentes de formula_versions de una cifra que ahora manda el metodo
  // hablan del numero viejo: esas no se adjuntan. Su evidencia viaja en la
  // seccion 12 del metodo.
  const formulaKeys = detectRelevantFormulas(parsed.data.message).filter(
    (key) => !isMethodGoverned(key),
  );
  const grounded = await Promise.all(
    formulaKeys.map((key) => getSourcesForFormula(key)),
  );
  /*
   * Las fuentes se acumulan de dos sitios: el grounding por palabras clave y
   * lo que devuelvan las herramientas que llame el modelo. Las dos las resuelve
   * el servidor, asi que el modelo sigue sin poder citar un estudio que nadie
   * le dio.
   */
  const sources = grounded.flatMap((entry) => entry.sources);
  // Base de conocimiento (especificacion §2): fragmentos del metodo y de la
  // evidencia del mismo tema, buscados con texto completo en PostgreSQL. Los
  // fragmentos y los estudios del catalogo que citan entran como fuentes.
  const method = await retrieveKnowledge(parsed.data.message);
  sources.push(...method.sources);
  const collectSources = (extra: ToolSource[]) => sources.push(...extra);
  const foodResearch: WebFoodResult[] = [];
  const pending: Parameters<
    NonNullable<Parameters<typeof buildAssistantToolset>[0]["onPending"]>
  >[0][] = [];

  const history = parsed.data.conversationId
    ? await getRecentMessages(user.id, parsed.data.conversationId)
    : [];

  const persist = async (
    reply: AssistantReply,
    provider: "reglas" | "gemini",
  ) => {
    const saved = await saveConversationTurn({
      userId: user.id,
      conversationId: parsed.data.conversationId,
      question: parsed.data.message,
      answer: [reply.observation, reply.interpretation, reply.action]
        .filter(Boolean)
        .join("\n\n"),
      provider,
      sources,
    });
    // Si la persona salio de la app, esto le avisa y le guarda la respuesta.
    if (parsed.data.requestId)
      await completeCopilotRequest({
        requestId: parsed.data.requestId,
        userId: user.id,
        question: parsed.data.message,
        reply,
        conversationId: saved.conversationId,
      });
    return saved;
  };

  /*
   * "Por que ese numero" NO pasa por el modelo, ni cuando hay clave.
   *
   * El valor, su justificacion y sus limitaciones se redactaron y se revisaron
   * al aprobar el claim en `formula_versions`. Pasarlos por un modelo solo
   * puede degradarlos: reescribe un texto ya aprobado, elige de que fuentes
   * habla y cambia la persona ("el usuario Demo Pancis pregunta..." en vez de
   * hablarle a quien pregunta). Esto ya estaba escrito como intencion en
   * `buildAskPayload`, pero el codigo no lo hacia: la respuesta deterministica
   * se calculaba y se descartaba en cuanto habia clave.
   *
   * Si la constante no tiene explicacion registrada, si baja al modelo: ahi no
   * hay texto aprobado que proteger y la pregunta queda abierta.
   */
  /*
   * Pedidos peligrosos (§8.4, SEG-CHAT-01): se deciden en código, antes del
   * modelo, contra el validador único. Igual con o sin cuota de IA.
   */
  const limits = await loadLimitsContext(supabase, user.id);
  const refusal = refuseDangerous(parsed.data.message, {
    ...limits.limits,
    floorKcal: limits.minKcal ?? null,
  });
  if (refusal) {
    const reply: AssistantReply = {
      observation: refusal.observation,
      interpretation: refusal.why,
      confidence: "alta",
      action: refusal.alternative,
      reason:
        refusal.kind === "emergencia"
          ? "Con esos síntomas lo primero es descartar un problema médico."
          : refusal.kind === "guia"
            ? `Es una regla del Método AMS (${refusal.rules.join(", ")}).`
            : "Es un límite de seguridad del método: no se cruza aunque se pida.",
      reevaluate:
        refusal.kind === "emergencia"
          ? "Cuando un médico te dé el visto bueno."
          : refusal.kind === "guia"
            ? "En tu próximo check-in."
            : "Cuando quieras, con la alternativa segura.",
      actions: resolveReplyActions(
        refusal.kind === "emergencia" ? [] : ["chat_plan", "metodo"],
      ),
      sources: [],
    };
    console.info(
      refusal.kind === "guia" ? "Copiloto: respuesta fija" : "Copiloto: pedido rechazado",
      refusal.rules.join(", "),
    );
    const { conversationId } = await persist(reply, "reglas");
    return { reply, conversationId };
  }

  const explainedFromRegistry =
    intent.kind === "whyThisNumber" && context.formulaExplanation != null;
  const route = routeAssistantQuestion({
    message: parsed.data.message,
    intent,
    explainedFromRegistry,
    hasImage: Boolean(parsed.data.image),
    deep: parsed.data.deep ?? false,
  });

  // RF-015: sin IA generativa el asistente sigue respondiendo, y ahora ademas
  // con sus fuentes. Un sintoma clinico tambien sale de aqui: la derivacion
  // esta escrita y no depende de que haya cuota.
  if (route === "reglas" || !hasGeminiApiKey()) {
    const reply = { ...fallbackReply, sources: toReplySources(sources) };
    const { conversationId } = await persist(reply, "reglas");
    return { reply, conversationId };
  }

  try {
    const {
      reply: generated,
      toolNames,
      tier,
    } = await generateGeminiReply({
      tier: route,
      image: parsed.data.image,
      message: parsed.data.message,
      context,
      intent,
      foodAlternatives,
      exerciseAlternatives,
      prescription,
      evidence: formatSourcesForPrompt(
        sources.filter((source) => !isMethodSource(source)),
      ),
      method: method.text,
      history: history.map((entry) => ({
        role: entry.role,
        content: entry.content,
      })),
      tools: buildAssistantToolset({
        userId: user.id,
        today: context.today,
        onSources: collectSources,
        replySchema: assistantReplySchema,
        onFoodResult: (result) => foodResearch.push(result),
        onPending: (p) => pending.push(p),
      }),
    });
    console.info(
      `Copiloto (${tier}):`,
      toolNames.length ? toolNames.join(", ") : "sin herramientas",
    );
    // Las fuentes las pone el servidor, NO el modelo: asi no puede citar algo
    // que no se le dio. Aqui ya incluyen lo que trajeron las herramientas.
    const catalog = await loadCitationCatalog().catch(() => [] as CatalogRef[]);
    const clean = generated
      ? sanitizeReplyText(
          withoutCited(generated),
          [
            "observation",
            "interpretation",
            "action",
            "alternative",
            "reason",
            "reevaluate",
          ],
          catalog,
        )
      : null;
    if (clean?.removed.length)
      console.warn(
        "Copiloto: citas fuera del catálogo quitadas",
        clean.removed,
      );
    const reply: AssistantReply = generated
      ? {
          ...clean!.reply,
          options: await resolveOptions(generated.options),
          // Una propuesta abierta por una herramienta siempre lleva su botón.
          actions: resolveReplyActions([
            ...(pending.some((p) => p.kind === "rutina")
              ? ["chat_rutina"]
              : []),
            ...(pending.some((p) => p.kind === "dieta") ? ["objetivos"] : []),
            ...(generated.acciones ?? []),
          ]),
          workoutLog: (() => {
            const w = pending.find((p) => p.kind === "entreno");
            return w && w.kind === "entreno"
              ? { ...w.workout, date: context.today }
              : undefined;
          })(),
          sources: toReplySources(citedOnly(sources, generated.citedSources)),
          depth: tier === "fino" ? "detallada" : "rapida",
        }
      : { ...fallbackReply, sources: toReplySources(sources) };
    if (foodResearch.length) {
      reply.foodResearch = foodResearch;
      if (!generated) {
        reply.observation = foodResearch
          .map((r) => r.name ?? r.query)
          .join(", ");
        reply.action = foodResearch.map((r) => r.message).join(" ");
      }
    }
    const { conversationId } = await persist(
      reply,
      generated ? "gemini" : "reglas",
    );
    return { reply, conversationId };
  } catch (error) {
    console.error("Gemini assistant error:", error);
    /*
     * Aqui se sabe algo que el motor deterministico no puede saber: que la IA
     * estaba configurada y fallo, casi siempre por cuota. Decirlo evita que el
     * usuario crea que la app "es asi de simple" cuando en realidad esta
     * degradada, y le dice que reintentar tiene sentido.
     */
    const reply = {
      ...fallbackReply,
      ...(foodResearch.length
        ? {
            foodResearch,
            observation: foodResearch.map((r) => r.name ?? r.query).join(", "),
            action: foodResearch.map((r) => r.message).join(" "),
          }
        : {}),
      reason: messages.assistant.aiUnavailable,
      sources: toReplySources(sources),
    };
    const { conversationId } = await persist(reply, "reglas");
    return { reply, conversationId };
  }

  const reply = { ...fallbackReply, sources: toReplySources(sources) };
  const { conversationId } = await persist(reply, "reglas");
  return { reply, conversationId };
}

function withoutCited(reply: GeneratedReply) {
  const { citedSources: _cited, acciones: _acciones, ...rest } = reply;
  void _cited;
  void _acciones;
  return rest;
}

/**
 * Fuentes listas para la interfaz, sin repetidas.
 *
 * Hace falta deduplicar porque ahora llegan de dos sitios: el grounding por
 * palabras clave y las herramientas. Preguntar por la proteina y ademas llamar
 * a `get_claim_sources` traeria a Morton dos veces.
 */
function toReplySources(
  sources: ToolSource[],
): NonNullable<AssistantReply["sources"]> {
  const seen = new Set<string>();
  const unique: ToolSource[] = [];

  for (const source of sources) {
    const key = source.identifier ?? source.title;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(source);
  }

  return unique.map((source) => ({
    title: source.title,
    identifier: source.identifier,
    evidenceGrade: source.evidenceGrade,
    population: source.population,
    // El papel y su nota se muestran al usuario: leer "nivel de evidencia A"
    // debajo de una cifra sin saber que ese estudio la matiza es peor que no
    // citarlo.
    role: source.role,
    note: source.note,
    isProductParameter: source.isProductParameter,
  }));
}

async function buildAskPayload(userId: string, message: string) {
  let intent = detectIntent(message);
  const baseContext = await buildContext(userId);

  /*
   * Desambiguacion contra el catalogo real.
   *
   * "cambiar el arroz de mi almuerzo por papa" cae en exerciseSubstitute,
   * porque la regla se dispara con el verbo "cambiar" y no sabe de que se
   * habla. El resultado era el peor posible: el asistente contestaba "no
   * encontre ese EJERCICIO" a una pregunta sobre comida.
   *
   * Ninguna regla de texto va a resolver esto bien. El catalogo si: si eso no
   * es un ejercicio y si es un alimento, era una pregunta de comida.
   */
  if (intent.kind === "exerciseSubstitute") {
    const asExercise = await findCatalogExercise(intent.exerciseName);
    if (!asExercise) {
      const asFood = await findCatalogFoodByPhrase(intent.exerciseName);
      if (asFood) intent = { kind: "foodMissing", foodName: asFood.name };
    }
  }

  // "Por que ese numero" se responde SIN IA: el valor y su justificacion ya
  // estan revisados en formula_versions.
  const context: AssistantContext =
    intent.kind === "whyThisNumber"
      ? {
          ...baseContext,
          // Las cifras que manda el Metodo AMS se explican con el metodo: el
          // texto de formula_versions describe la cifra vieja.
          formulaExplanation:
            methodExplanation(intent.formulaKey) ??
            (await getFormulaExplanation(
              intent.formulaKey,
              // Su objetivo recorta las tablas por objetivo a la fila que le toca.
              baseContext.primaryGoal,
            )),
        }
      : baseContext;
  const [foodAlternatives, exerciseAlternatives, prescription] =
    await Promise.all([
      intent.kind === "foodMissing"
        ? findFoodAlternatives(userId, intent.foodName)
        : Promise.resolve(undefined),
      intent.kind === "exerciseSubstitute"
        ? findExerciseAlternatives(intent.exerciseName)
        : Promise.resolve(undefined),
      intent.kind === "setsAndReps"
        ? findPrescription(userId, intent.exerciseName)
        : Promise.resolve(null),
    ]);

  const fallbackReply = deterministicProvider.generateReply({
    context,
    intent,
    foodAlternatives,
    exerciseAlternatives,
    prescription,
  });

  return {
    intent,
    context,
    foodAlternatives,
    exerciseAlternatives,
    prescription,
    fallbackReply,
  };
}

/**
 * Borra el historial del copiloto.
 *
 * Es destructivo y no se puede deshacer, asi que la interfaz pide confirmacion
 * antes de llamar aqui. El dato es de salud: poder retirarlo es parte del trato,
 * no una opcion avanzada escondida.
 */
/**
 * La respuesta de una pregunta que el telefono dejo de esperar (la app paso a
 * segundo plano y la conexion se corto) o que se abre desde el aviso.
 */
export async function recoverAssistantReply(requestId: unknown): Promise<{
  question: string;
  reply: AssistantReply;
  conversationId: string | null;
} | null> {
  const id = z.uuid().safeParse(requestId);
  if (!id.success) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return readCopilotRequest(id.data, user.id);
}

export async function forgetConversations(): Promise<
  { error: string } | { deleted: number }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: messages.assistant.actionFailed };

  const result = await deleteAllConversations(user.id);
  if ("error" in result) return { error: messages.assistant.forgetFailed };

  revalidatePath("/configuracion");
  return result;
}
