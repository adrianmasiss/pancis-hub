import { createClient } from "@/lib/supabase/server";
import type { EngineExercise } from "@/features/method/lib/routine-engine";

type CatalogRow = {
  id: string;
  name: string;
  primary_muscle: string;
  secondary_muscles: string[] | null;
  movement_pattern: string | null;
  equipment: string | null;
  difficulty: string | null;
  /** Función según el Método AMS (dsf-functions.ts); null sin clasificar. */
  dsf_function: string | null;
  dsf_secondary: string[] | null;
  dsf_profile: string | null;
  /** Animación o foto, para las listas con imagen. */
  image_url: string | null;
  gif_url: string | null;
};

/* SERVER-ONLY. El catálogo entero (unos 2.200 ejercicios) en memoria del servidor por
   unos minutos: emparejar una rutina o buscar en español necesita verlo
   todo, y pedirlo en cada letra o en cada línea sería pedirlo cien veces. */
let cache: { at: number; rows: CatalogRow[] } | null = null;
const TTL_MS = 10 * 60 * 1000;

export async function loadExerciseCatalog(): Promise<CatalogRow[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  const supabase = await createClient();
  const rows: CatalogRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("exercise_catalog")
      .select(
        "id, name, primary_muscle, secondary_muscles, movement_pattern, equipment, difficulty, dsf_function, dsf_secondary, dsf_profile, image_url, gif_url",
      )
      .is("deleted_at", null)
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as CatalogRow[]));
    if ((data ?? []).length < 1000) break;
  }
  cache = { at: Date.now(), rows };
  return rows;
}

/* SERVER-ONLY. El catálogo que usa el motor de rutina (§5.4): solo los
   ejercicios con etiquetas v2 y un rol que el motor puede elegir. */
type EngineRow = {
  id: string;
  name: string;
  image_url: string | null;
  family_v2: string;
  movement_pattern_v2: string | null;
  kind_v2: string | null;
  primary_group_v2: string | null;
  muscle_groups_v2: Record<string, number> | null;
  equipment_required: string[] | null;
  joint_load_v2: Record<string, number> | null;
  resistance_profile_v2: string | null;
  stability_v2: number | null;
  technical_demand_v2: number | null;
  difficulty_v2: string | null;
  ai_role: string | null;
  flags_v2: string[] | null;
  tag_confidence: string | null;
  needs_review: boolean | null;
};

let engineCache: { at: number; rows: EngineExercise[] } | null = null;

export async function loadEngineCatalog(): Promise<EngineExercise[]> {
  if (engineCache && Date.now() - engineCache.at < TTL_MS)
    return engineCache.rows;
  const supabase = await createClient();
  const rows: EngineRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("exercise_catalog")
      .select(
        "id, name, image_url, family_v2, movement_pattern_v2, kind_v2, primary_group_v2, muscle_groups_v2, equipment_required, joint_load_v2, resistance_profile_v2, stability_v2, technical_demand_v2, difficulty_v2, ai_role, flags_v2, tag_confidence, needs_review",
      )
      .is("deleted_at", null)
      .not("family_v2", "is", null)
      .in("ai_role", ["principal", "alternativa", "complementario"])
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as unknown as EngineRow[]));
    if ((data ?? []).length < 1000) break;
  }
  const exercises = rows.map((r) => ({
    id: r.id,
    name: r.name,
    family: r.family_v2,
    pattern: r.movement_pattern_v2,
    kind: r.kind_v2,
    primaryGroup: r.primary_group_v2,
    groups: r.muscle_groups_v2 ?? {},
    equipment: r.equipment_required ?? [],
    jointLoad: r.joint_load_v2 ?? {},
    profile: r.resistance_profile_v2,
    stability: r.stability_v2,
    technique: r.technical_demand_v2,
    difficulty: r.difficulty_v2,
    role: r.ai_role,
    flags: r.flags_v2 ?? [],
    confidence: r.tag_confidence,
    needsReview: Boolean(r.needs_review),
    hasImage: r.image_url !== null,
  }));
  engineCache = { at: Date.now(), rows: exercises };
  return exercises;
}
