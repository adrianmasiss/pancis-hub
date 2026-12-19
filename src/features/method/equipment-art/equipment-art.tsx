import { EQUIPMENT_ART } from "./art.generated";

/**
 * Ilustración de una pieza de equipo (ids de `equipment_items`). Dibujo de
 * línea propio, sin marcas: una tinta que sigue al texto (`currentColor`) y
 * la pieza que se usa en el acento (`--eq-accent`, naranja por omisión).
 *
 * Con `decorative` no se anuncia (cuando el nombre ya está escrito al lado);
 * si no, lleva su texto alternativo en español.
 */
export function EquipmentArt({
  id,
  size = 40,
  decorative = false,
  className,
}: {
  id: string;
  size?: number;
  decorative?: boolean;
  className?: string;
}) {
  const art = EQUIPMENT_ART[id];
  if (!art) return null;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 96"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={["eq-art", className].filter(Boolean).join(" ")}
      data-small={size < 56 ? "" : undefined}
      {...(decorative
        ? { "aria-hidden": true, focusable: false }
        : { role: "img", "aria-label": art.label })}
      /* Contenido fijo del repositorio (svg/ → art.generated.ts), nunca
         del usuario ni de la red. */
      dangerouslySetInnerHTML={{ __html: art.body }}
    />
  );
}

export function hasEquipmentArt(id: string): boolean {
  return id in EQUIPMENT_ART;
}

export function equipmentArtLabel(id: string): string | null {
  return EQUIPMENT_ART[id]?.label ?? null;
}

/**
 * El equipo «grueso» de una ficha (`exercise_catalog.equipment`) solo tiene
 * dibujo cuando no hay duda de qué pieza es. «balon» (balón medicinal o
 * pelota), «cuerda» y «maquina» quedan sin dibujo: mostrar uno sería
 * adivinar.
 */
const COARSE: Record<string, string> = {
  barra: "barra_olimpica",
  mancuernas: "mancuernas",
  kettlebell: "kettlebell",
  banda: "bandas_elasticas",
  polea: "polea_alta",
  rueda: "rueda_abdominal",
  rodillo: "rodillo_espuma",
  neumatico: "implementos_strongman",
};

export function artForCatalogEquipment(
  equipment: string | null | undefined,
): string | null {
  return equipment ? (COARSE[equipment] ?? null) : null;
}
