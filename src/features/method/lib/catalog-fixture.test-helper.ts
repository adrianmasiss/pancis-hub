/**
 * Solo para pruebas: el catálogo real de ejercicios v2 (1740 activos) leído
 * de la migración `20261207000000_exercise_catalog_tags_v2.sql`, y el equipo
 * de `20261207000300_perfil_planes_inventario.sql`. Así las pruebas del
 * motor de rutina usan las mismas etiquetas que producción, sin copiarlas.
 *
 * La migración no trae los nombres: se arma uno legible con la familia y el
 * equipo (los filtros por nombre de lesión no aplican a estos nombres).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { EngineExercise } from "./routine-engine";

const MIGRATIONS = join(process.cwd(), "supabase/migrations");

const COLS =
  "id,family_v2,category_v2,movement_pattern_v2,kind_v2,primary_muscle_v2,primary_group_v2,muscles_v2,muscle_groups_v2,equipment_required,joint_load_v2,resistance_profile_v2,is_unilateral_v2,stability_v2,technical_demand_v2,systemic_fatigue_v2,difficulty_v2,ai_role,flags_v2,tag_confidence,tag_sources,tag_notes,needs_review".split(
    ",",
  );

/** Una tupla SQL `('a', 1, true, NULL, '{"x": 1}')` → valores. */
function parseTuple(line: string): unknown[] {
  const s = line.trim().replace(/[,;]$/, "").slice(1, -1);
  const out: unknown[] = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === "'") {
      let j = i + 1;
      let buf = "";
      for (;;) {
        if (s[j] === "'" && s[j + 1] === "'") {
          buf += "'";
          j += 2;
          continue;
        }
        if (s[j] === "'") break;
        buf += s[j];
        j++;
      }
      out.push(buf);
      i = j + 1;
    } else {
      let j = s.indexOf(",", i);
      if (j < 0) j = s.length;
      const tok = s.slice(i, j).trim();
      out.push(
        tok === "NULL"
          ? null
          : tok === "true"
            ? true
            : tok === "false"
              ? false
              : Number(tok),
      );
      i = j;
    }
    while (i < s.length && (s[i] === "," || s[i] === " ")) i++;
  }
  return out;
}

let cached: EngineExercise[] | null = null;

/** Equipo agregado por migraciones posteriores (20261214000200: bancos). */
const PATCHES = (() => {
  const sql = readFileSync(
    join(MIGRATIONS, "20261214000200_catalogo_equipo_banco_y_pesas.sql"),
    "utf8",
  );
  const m = new Map<string, string[]>();
  for (const [, id, item] of sql.matchAll(
    /\('([0-9a-f-]{36})', '([a-z_]+)'\)/g,
  ))
    m.set(id!, [...(m.get(id!) ?? []), item!]);
  return m;
})();

export function loadCatalogV2(): EngineExercise[] {
  if (cached) return cached;
  const sql = readFileSync(
    join(MIGRATIONS, "20261207000000_exercise_catalog_tags_v2.sql"),
    "utf8",
  );
  cached = sql
    .split("\n")
    .filter((l) => l.startsWith("('"))
    .map((l) => {
      const v = parseTuple(l);
      const r = Object.fromEntries(COLS.map((c, i) => [c, v[i]])) as Record<
        string,
        unknown
      >;
      const json = <T>(x: unknown, fallback: T): T =>
        typeof x === "string" ? (JSON.parse(x) as T) : fallback;
      const equipment = [
        ...json<string[]>(r.equipment_required, []),
        ...(PATCHES.get(r.id as string) ?? []),
      ];
      return {
        id: r.id as string,
        name: `${String(r.family_v2).replace(/_/g, " ")} (${equipment.join(", ") || "peso corporal"}) ${String(r.id).slice(0, 4)}`,
        family: r.family_v2 as string,
        pattern: (r.movement_pattern_v2 as string) ?? null,
        kind: (r.kind_v2 as string) ?? null,
        primaryGroup: (r.primary_group_v2 as string) ?? null,
        groups: json<Record<string, number>>(r.muscle_groups_v2, {}),
        equipment,
        jointLoad: json<Record<string, number>>(r.joint_load_v2, {}),
        profile: (r.resistance_profile_v2 as string) ?? null,
        stability: (r.stability_v2 as number) ?? null,
        technique: (r.technical_demand_v2 as number) ?? null,
        difficulty: (r.difficulty_v2 as string) ?? null,
        role: (r.ai_role as string) ?? null,
        flags: json<string[]>(r.flags_v2, []),
        confidence: (r.tag_confidence as string) ?? null,
        needsReview: Boolean(r.needs_review),
        hasImage: false,
      };
    });
  return cached;
}

/** `equipment_items`: id → grupo. */
export function loadEquipmentGroups(): Map<string, string> {
  const sql = readFileSync(
    join(MIGRATIONS, "20261207000300_perfil_planes_inventario.sql"),
    "utf8",
  );
  const map = new Map<string, string>();
  for (const m of sql.matchAll(
    /\('([a-z0-9_]+)', '([a-z_]+)', '[^']*', \d+, \d+\)/g,
  ))
    map.set(m[1]!, m[2]!);
  return map;
}
