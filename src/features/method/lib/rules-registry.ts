/**
 * Registro de reglas en la base (especificación §2, capa 1).
 *
 * `reglas.json` es la fuente: el código lo lee directo (síncrono, sirve
 * también en el cliente). Para que Evidencia y el copiloto expliquen los
 * MISMOS números, cada valor se siembra en `formula_versions` con su
 * `kb_version`, fuente y grado. Este módulo arma esas filas; lo usan el
 * script que escribe la migración (`scripts/sembrar-reglas.mts`) y la prueba
 * que comprueba que lo sembrado coincide con `reglas.json`.
 *
 * Puro y sin imports: recibe `reglas` como parámetro para que el script de
 * Node lo pueda importar sin el empaquetador.
 */

export type ReglasJson = {
  version: string;
  valores: Record<string, unknown>;
  registro: Record<
    string,
    {
      unidad: string;
      nivel: "A" | "B" | "C" | "D";
      tipo: "metodo" | "evidencia" | "producto" | "adaptacion";
      fuente: string;
      claim?: string;
      /** Día en que la regla entró o cambió (AAAA-MM-DD). */
      desde?: string;
      /** Valor anterior, si cambió en esta versión. */
      antes?: unknown;
      /** Si entró nueva o cambió el día `desde`. */
      cambio?: string;
      /** Reels o videos del coach de donde viene. */
      coach?: CoachLink[];
      /** Fuentes científicas que la respaldan. */
      ciencia?: ScienceLink[];
    }
  >;
  reglas: {
    id: string;
    texto: string;
    fuente: string;
    nombre?: string;
    desde?: string;
    cambio?: string;
    nivel?: string;
    coach?: CoachLink[];
    ciencia?: ScienceLink[];
  }[];
};

export type CoachLink = { url: string; fecha: string };
export type ScienceLink = { cita: string; url: string };

export type RegistryRow = {
  key: string;
  value: unknown;
  unit: string;
  claim_ref: string | null;
  evidence_grade: "A" | "B" | "C" | "D";
  is_product_parameter: boolean;
  rationale: string;
  limitations: string | null;
  kb_version: string;
  /** Claves v1 de `formula_versions` que esta fila reemplaza. */
  replaces: string[];
};

/** Prefijo de las claves del registro, para no chocar con las de julio. */
export const REGISTRY_PREFIX = "ams.";

/**
 * Filas de julio (v1) que el registro reemplaza: se desactivan y sus fuentes
 * científicas pasan a la fila nueva. Las que no están aquí siguen activas
 * porque `reglas.json` no las cubre (motor de sustituciones y la fórmula del
 * basal).
 */
export const REPLACED_V1: Record<string, string> = {
  activity_factors: "factor_actividad",
  goal_adjustments: "deficit_moderado_kcal",
  safety_floor_factor: "piso_kcal",
  min_fat_g_per_kg: "grasa_rango_pct",
  fiber_g_per_1000_kcal: "fibra_g_por_1000kcal",
  water_ml_per_kg: "agua_ml_kg",
  weekly_rate_band_percent: "ritmo_max_pct_peso_semana",
  kcal_per_kg_body_mass: "kcal_por_kg_peso",
  protein_ranges: "proteina_g_kg",
  energy_availability_thresholds:
    "disponibilidad_energetica_alerta_kcal_kg_mlg",
  rir_by_goal: "rir",
  min_rest_seconds: "descanso_seg",
  weekly_set_ranges: "series_semanales_por_experiencia",
  tempo_very_slow_seconds: "tempo_aviso_seg",
  bia_individual_error: "bia_error_puntos_grasa",
  frequency_is_distribution: "frecuencia_min_por_musculo",
};

/** v1 que siguen vigentes (no las cubre `reglas.json`). */
export const KEPT_V1 = [
  "bmr_equation",
  "compatibility_profiles",
  "macro_tolerances_pct",
  "protein_fiber_density_weights",
] as const;

/**
 * La clave activa en `formula_versions` para una clave que cita el copiloto:
 * si la v1 fue reemplazada, la del registro.
 */
export function activeFormulaKey(key: string): string {
  const next = REPLACED_V1[key];
  return next ? `${REGISTRY_PREFIX}${next}` : key;
}

const TIPO_TEXTO: Record<ReglasJson["registro"][string]["tipo"], string> = {
  metodo: "Valor por defecto del Método AMS",
  evidencia: "Valor respaldado por la evidencia",
  producto: "Parámetro del producto (regla prudente, no un dato científico)",
  adaptacion: "Adaptación propia de Pancis Hub",
};

export function buildRegistryRows(reglas: ReglasJson): RegistryRow[] {
  const byTarget = new Map<string, string[]>();
  for (const [old, target] of Object.entries(REPLACED_V1))
    byTarget.set(target, [...(byTarget.get(target) ?? []), old]);

  return Object.keys(reglas.valores)
    .sort()
    .map((k) => {
      const meta = reglas.registro[k];
      if (!meta) throw new Error(`reglas.json: falta registro.${k}`);
      return {
        key: `${REGISTRY_PREFIX}${k}`,
        value: reglas.valores[k],
        unit: meta.unidad,
        claim_ref: meta.claim ?? null,
        evidence_grade: meta.nivel,
        is_product_parameter: meta.tipo === "producto",
        rationale: `${TIPO_TEXTO[meta.tipo]}. Fuente: ${meta.fuente}.`,
        limitations:
          meta.tipo === "adaptacion"
            ? "Adaptación propia (nivel C): se puede ajustar cuando la valide un profesional."
            : meta.tipo === "producto"
              ? "Es una regla del producto: la evidencia no fija este número exacto."
              : null,
        kb_version: reglas.version,
        replaces: (byTarget.get(k) ?? []).sort(),
      };
    });
}

/** Etiqueta de la carga útil dentro del SQL generado (dollar-quoting). */
export const PAYLOAD_TAG = "registro";

/** Extrae las filas sembradas de una migración generada. */
export function payloadFromMigration(sql: string): RegistryRow[] {
  const open = `$${PAYLOAD_TAG}$`;
  const start = sql.indexOf(open);
  const end = sql.indexOf(open, start + open.length);
  if (start < 0 || end < 0)
    throw new Error("La migración no trae la carga útil");
  return JSON.parse(sql.slice(start + open.length, end)) as RegistryRow[];
}

/** SQL de la migración que siembra el registro. Idempotente. */
export function registryMigrationSql(reglas: ReglasJson): string {
  const rows = buildRegistryRows(reglas);
  const payload = JSON.stringify(rows, null, 1);
  const tag = `$${PAYLOAD_TAG}$`;
  return `-- GENERADO por scripts/sembrar-reglas.mts desde src/features/method/reglas.json
-- (versión ${reglas.version}). No editar a mano: cambiar reglas.json y volver a generar.
--
-- Siembra el registro de reglas (especificación §2) en formula_versions con
-- clave «${REGISTRY_PREFIX}<valor>», kb_version, fuente y grado. Por cada clave:
-- si la fila activa ya tiene el mismo valor y la misma kb_version, no hace
-- nada; si no, desactiva la activa (no la borra) y crea la versión siguiente.
-- Las filas v1 que el registro reemplaza (REPLACED_V1) se desactivan y sus
-- fuentes científicas pasan a la fila nueva.

ALTER TABLE public.formula_versions ADD COLUMN IF NOT EXISTS kb_version text;
COMMENT ON COLUMN public.formula_versions.kb_version IS
  'Versión de reglas.json (base de conocimiento) que sembró la fila. Null en las filas anteriores al registro.';

DO $do$
DECLARE
  r record;
  activa public.formula_versions%ROWTYPE;
  nueva uuid;
  vieja text;
  habia boolean;
BEGIN
  FOR r IN
    SELECT * FROM jsonb_to_recordset(${tag}${payload}${tag}::jsonb) AS x(
      key text, value jsonb, unit text, claim_ref text, evidence_grade text,
      is_product_parameter boolean, rationale text, limitations text,
      kb_version text, replaces jsonb)
  LOOP
    SELECT * INTO activa FROM public.formula_versions
      WHERE key = r.key AND is_active;
    habia := FOUND;
    IF habia AND activa.value = r.value AND activa.kb_version IS NOT DISTINCT FROM r.kb_version THEN
      CONTINUE;
    END IF;
    IF habia THEN
      UPDATE public.formula_versions SET is_active = false WHERE id = activa.id;
    END IF;
    INSERT INTO public.formula_versions
      (key, version, value, unit, claim_ref, evidence_grade, is_product_parameter,
       rationale, limitations, effective_from, is_active, approved_by, approved_at, kb_version)
    VALUES
      (r.key,
       coalesce((SELECT max(version) FROM public.formula_versions WHERE key = r.key), 0) + 1,
       r.value, r.unit, r.claim_ref, r.evidence_grade, r.is_product_parameter,
       r.rationale, r.limitations, current_date, true, 'Adrian', now(), r.kb_version)
    RETURNING id INTO nueva;

    -- Fuentes: las de la versión anterior de la misma clave y las de las v1 que reemplaza.
    FOR vieja IN SELECT jsonb_array_elements_text(r.replaces) LOOP
      INSERT INTO public.formula_version_sources (formula_version_id, research_source_id, role, note)
      SELECT nueva, s.research_source_id, s.role, s.note
      FROM public.formula_version_sources s
      JOIN public.formula_versions f ON f.id = s.formula_version_id
      WHERE f.key = vieja AND f.version = (SELECT max(version) FROM public.formula_versions WHERE key = vieja)
      ON CONFLICT DO NOTHING;
      UPDATE public.formula_versions SET is_active = false WHERE key = vieja AND is_active;
    END LOOP;
    IF habia THEN
      INSERT INTO public.formula_version_sources (formula_version_id, research_source_id, role, note)
      SELECT nueva, s.research_source_id, s.role, s.note
      FROM public.formula_version_sources s WHERE s.formula_version_id = activa.id
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END
$do$;
`;
}
