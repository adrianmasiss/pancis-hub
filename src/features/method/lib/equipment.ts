/**
 * Inventario de equipo por lugar (especificación §3.4). Los ids son los de
 * `equipment_items` (migración 20261207000300), los mismos de
 * `exercise_catalog.equipment_required`: el motor de rutina del paso 5
 * filtra con `equipment_required <@ items`.
 *
 * Los preajustes son puntos de partida del producto (listas, no números):
 * la persona marca o desmarca cada ítem después.
 */

export type EquipmentLocation = "gimnasio" | "casa";

export const EQUIPMENT_PRESETS = [
  {
    id: "gimnasio_completo",
    label: "Gimnasio completo",
    sub: "Barras, mancuernas, poleas y máquinas",
    location: "gimnasio",
  },
  {
    id: "gimnasio_basico",
    label: "Gimnasio básico",
    sub: "Peso libre, rack, poleas y pocas máquinas",
    location: "gimnasio",
  },
  {
    id: "gimnasio_casa",
    label: "Gimnasio en casa",
    sub: "Rack, barra, discos, banco, mancuernas y dominadas",
    location: "casa",
  },
  {
    id: "casa_mancuernas",
    label: "Casa con mancuernas",
    sub: "Mancuernas y bandas (marca banco o pelota si tienes)",
    location: "casa",
  },
  {
    id: "peso_corporal_bandas",
    label: "Solo peso corporal y bandas",
    sub: "Sin pesas",
    location: "casa",
  },
] as const;

export type EquipmentPreset = (typeof EQUIPMENT_PRESETS)[number]["id"];

/** Grupos de `equipment_items.group_id`, en el orden de la §3.4. */
export const EQUIPMENT_GROUPS = [
  { id: "peso_libre", label: "Peso libre" },
  { id: "bancos_estaciones", label: "Bancos y estaciones" },
  { id: "poleas", label: "Poleas" },
  { id: "maquinas_torso", label: "Máquinas de torso" },
  { id: "maquinas_pierna", label: "Máquinas de pierna" },
  { id: "accesorios", label: "Accesorios" },
  { id: "cardio", label: "Cardio" },
  { id: "otros", label: "Otros" },
] as const;

export type EquipmentItem = {
  id: string;
  group_id: string;
  label: string;
  exercise_count: number;
  sort_order: number;
};

const BASICO = [
  "barra_olimpica",
  "discos",
  "barra_z",
  "mancuernas",
  "kettlebell",
  "banco_plano",
  "banco_ajustable",
  "rack_sentadilla",
  "smith",
  "barra_dominadas",
  "paralelas_fondos",
  "cajon_step",
  "polea_alta",
  "polea_baja",
  "remo_sentado_polea",
  "pec_deck",
  "prensa_piernas",
  "extension_cuadriceps",
  "curl_femoral_acostado",
  "bandas_elasticas",
  "fitball",
  "rueda_abdominal",
  "cuerda_saltar",
  "rodillo_espuma",
  "soga_o_toalla",
  "caminadora",
  "bicicleta_estatica",
  "eliptica",
];

/** Lo que casi ningún gimnasio comercial tiene: se marca a mano si hay. */
const RARO = new Set([
  "ghd",
  "cadenas",
  "anillas",
  "cuerda_trepar",
  "trineo",
  "cuerdas_batalla",
  "ski_ergometro",
  "implementos_strongman",
  "maquina_especifica",
]);

/** Decisión del dueño (paso 3): exactamente estos seis. */
const GIMNASIO_CASA = [
  "rack_sentadilla",
  "barra_olimpica",
  "discos",
  "banco_ajustable",
  "mancuernas",
  "barra_dominadas",
];

// Sin banco ni pelota: en casa solo cuentan si la persona los marca
// (decisión del dueño, paso 5).
const CASA_MANCUERNAS = [
  "mancuernas",
  "bandas_elasticas",
  "minibandas",
  "soga_o_toalla",
];

const PESO_CORPORAL = ["bandas_elasticas", "minibandas", "soga_o_toalla"];

/** Los ítems de un preajuste, sobre el catálogo que hay en la base. */
export function presetItems(
  preset: EquipmentPreset,
  catalog: Pick<EquipmentItem, "id">[],
): string[] {
  const known = new Set(catalog.map((c) => c.id));
  const list =
    preset === "gimnasio_completo"
      ? catalog.map((c) => c.id).filter((id) => !RARO.has(id))
      : preset === "gimnasio_basico"
        ? BASICO
        : preset === "gimnasio_casa"
          ? GIMNASIO_CASA
          : preset === "casa_mancuernas"
            ? CASA_MANCUERNAS
            : PESO_CORPORAL;
  return list.filter((id) => known.has(id));
}

/** Los preajustes que tienen sentido en cada lugar. */
export function presetsFor(location: EquipmentLocation) {
  return EQUIPMENT_PRESETS.filter((p) => p.location === location);
}

/** Respuesta vieja de «¿Con qué entrenas?» → preajuste. */
export function presetFromLegacy(
  equipment: "gym_completo" | "basico" | "mancuernas" | "casa" | undefined,
): EquipmentPreset | null {
  switch (equipment) {
    case "gym_completo":
      return "gimnasio_completo";
    case "basico":
      return "gimnasio_basico";
    case "mancuernas":
      return "casa_mancuernas";
    case "casa":
      return "peso_corporal_bandas";
    default:
      return null;
  }
}

export type Inventory = {
  location: EquipmentLocation;
  preset: EquipmentPreset | null;
  items: string[];
  maxDumbbellKg?: number | null;
  maxKettlebellKg?: number | null;
  dumbbellsAdjustable?: boolean | null;
  /** No está guardado: se armó con la respuesta vieja para precargar. */
  derived?: boolean;
};

/** Lugares que pide la respuesta de la pregunta 12. */
export function locationsFor(
  location: "gimnasio" | "casa" | "ambos" | undefined,
): EquipmentLocation[] {
  if (location === "ambos") return ["gimnasio", "casa"];
  return location ? [location] : [];
}

/**
 * Precarga para quien respondió el cuestionario viejo: el inventario que
 * corresponde a su respuesta, marcado `derived` (no se guarda hasta que la
 * persona lo confirme).
 */
export function inventoryFromLegacy(
  equipment: "gym_completo" | "basico" | "mancuernas" | "casa" | undefined,
  catalog: Pick<EquipmentItem, "id">[],
): Inventory | null {
  const preset = presetFromLegacy(equipment);
  if (!preset) return null;
  const meta = EQUIPMENT_PRESETS.find((p) => p.id === preset)!;
  return {
    location: meta.location,
    preset,
    items: presetItems(preset, catalog),
    derived: true,
  };
}

/** Lo que un ítem permite además de sí mismo: un banco ajustable se pone plano. */
const ALSO_SERVES_AS: Record<string, string[]> = {
  banco_ajustable: ["banco_plano"],
};

/** El inventario con lo que cada ítem también permite (para filtrar ejercicios). */
export function expandInventory(items: readonly string[]): string[] {
  return [
    ...new Set(items.flatMap((id) => [id, ...(ALSO_SERVES_AS[id] ?? [])])),
  ];
}

const BENCHES = new Set([
  "banco_plano",
  "banco_ajustable",
  "banco_declinado",
  "banco_predicador",
]);

/**
 * Protección por nombre: un ejercicio que dice banco, predicador o Scott y
 * no pide ningún banco ni máquina quedó mal etiquetado; solo vale si hay un
 * banco en el inventario.
 */
export function needsUnlistedBench(
  e: { name: string; equipment: readonly string[] },
  machineItems: readonly string[],
): boolean {
  return (
    /\bbanco\b|predicador|scott/i.test(e.name) &&
    !e.equipment.some((x) => BENCHES.has(x) || machineItems.includes(x))
  );
}

export function hasBench(items: Iterable<string>): boolean {
  for (const id of items) if (BENCHES.has(id)) return true;
  return false;
}

const BALLS = new Set(["fitball", "bosu", "balon_medicinal"]);

/**
 * Lo mismo para pelotas: un ejercicio que dice pelota, fitball, bosu o balón
 * y no pide ninguna quedó mal etiquetado; solo vale si hay una en el
 * inventario.
 */
export function needsUnlistedBall(e: {
  name: string;
  equipment: readonly string[];
}): boolean {
  return (
    /pelota|fitball|bosu|bal[oó]n/i.test(e.name) &&
    !e.equipment.some((x) => BALLS.has(x))
  );
}

export function hasBall(items: Iterable<string>): boolean {
  for (const id of items) if (BALLS.has(id)) return true;
  return false;
}

/** Grupos de equipo guiado (máquinas y poleas): ahí se permite el fallo (§5.5). */
const MACHINE_GROUPS = new Set(["poleas", "maquinas_torso", "maquinas_pierna"]);

/** Ids de máquina o polea (más la Smith), para la prescripción del motor. */
export function machineItemIds(
  catalog: Pick<EquipmentItem, "id" | "group_id">[],
): string[] {
  return catalog
    .filter((c) => MACHINE_GROUPS.has(c.group_id) || c.id === "smith")
    .map((c) => c.id);
}

type Coarse =
  "gimnasio" | "mancuernas" | "barra" | "maquinas" | "kettlebell" | "bandas";

/**
 * Puente con el generador actual (que filtra por 6 tipos gruesos de equipo)
 * hasta que el motor del paso 5 use `equipment_required`. Une los
 * inventarios de todos los lugares.
 */
export function coarseEquipment(
  inventories: Pick<Inventory, "items">[],
  catalog: Pick<EquipmentItem, "id" | "group_id">[],
): Coarse[] {
  const items = new Set(inventories.flatMap((i) => i.items));
  const group = new Map(catalog.map((c) => [c.id, c.group_id]));
  const has = (id: string) => items.has(id);
  const machines = [...items].some((id) =>
    ["poleas", "maquinas_torso", "maquinas_pierna"].includes(
      group.get(id) ?? "",
    ),
  );
  const barbell = has("barra_olimpica") || has("barra_z");
  if (machines && barbell && has("mancuernas") && has("polea_alta"))
    return ["gimnasio"];
  const out: Coarse[] = [];
  if (has("mancuernas")) out.push("mancuernas");
  if (barbell) out.push("barra");
  if (machines || has("smith")) out.push("maquinas");
  if (has("kettlebell")) out.push("kettlebell");
  if (has("bandas_elasticas") || has("minibandas")) out.push("bandas");
  return out;
}
