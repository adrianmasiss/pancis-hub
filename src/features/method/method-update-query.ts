import { createClient } from "@/lib/supabase/server";
import reglas from "./reglas.json";
import { methodUpdate, type MethodUpdate } from "./lib/method-update";

const PREFIX = "ams.";

/**
 * Los valores de las reglas como estaban en una `kb_version`: para cada
 * clave, la fila del registro con la versión más alta que no pase de esa.
 * Null si el registro no tiene esa versión (no se puede comparar).
 *
 * SERVER-ONLY.
 */
async function rulesAt(
  kbVersion: string,
): Promise<Record<string, unknown> | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("formula_versions")
    .select("key, value, version, kb_version")
    .like("key", `${PREFIX}%`)
    .not("kb_version", "is", null)
    .lte("kb_version", kbVersion);
  if (!data?.some((r) => r.kb_version === kbVersion)) return null;
  const best = new Map<string, { version: number; value: unknown }>();
  for (const r of data) {
    const key = r.key.slice(PREFIX.length);
    const prev = best.get(key);
    if (!prev || r.version > prev.version)
      best.set(key, { version: r.version, value: r.value });
  }
  return Object.fromEntries([...best].map(([k, v]) => [k, v.value]));
}

/** El aviso «Hay una actualización del método» de un plan, o null. */
export async function getMethodUpdate(
  plan: "dieta" | "rutina",
  row: { origin: string | null; kb_version: string | null } | null,
): Promise<MethodUpdate | null> {
  if (!row || row.origin !== "ia" || row.kb_version === reglas.version)
    return null;
  const old = row.kb_version ? await rulesAt(row.kb_version) : null;
  return methodUpdate({
    plan,
    origin: row.origin,
    planVersion: row.kb_version,
    currentVersion: reglas.version,
    old,
    current: reglas.valores as Record<string, unknown>,
  });
}
