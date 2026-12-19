"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { EquipmentArt } from "@/features/method/equipment-art/equipment-art";
import {
  EQUIPMENT_GROUPS,
  EQUIPMENT_PRESETS,
  locationsFor,
  presetItems,
  type EquipmentItem,
  type EquipmentLocation,
  type EquipmentPreset,
  type Inventory,
} from "@/features/method/lib/equipment";

const PLACE: Record<EquipmentLocation, string> = {
  gimnasio: "Gimnasio",
  casa: "Casa",
};

/**
 * Inventario de equipo por lugar (§3.4): preajuste, luego marcar o
 * desmarcar cada ítem del catálogo. Con «Ambos», un inventario por lugar.
 */
export function InventoryEditor({
  location,
  catalog,
  inventories,
  onChange,
}: {
  location: "gimnasio" | "casa" | "ambos" | undefined;
  catalog: EquipmentItem[];
  inventories: Inventory[];
  onChange: (next: Inventory[]) => void;
}) {
  const places = locationsFor(location);
  const [tab, setTab] = useState<EquipmentLocation>(places[0] ?? "gimnasio");
  const place = places.includes(tab) ? tab : (places[0] ?? "gimnasio");
  const inv = inventories.find((i) => i.location === place);

  const put = (next: Inventory) =>
    onChange([
      ...inventories.filter((i) => i.location !== next.location),
      { ...next, derived: false },
    ]);

  const choosePreset = (preset: EquipmentPreset) =>
    put({
      location: place,
      preset,
      items: presetItems(preset, catalog),
      maxDumbbellKg: inv?.maxDumbbellKg ?? null,
      maxKettlebellKg: inv?.maxKettlebellKg ?? null,
      dumbbellsAdjustable: inv?.dumbbellsAdjustable ?? null,
    });

  const toggle = (id: string) => {
    if (!inv) return;
    const has = inv.items.includes(id);
    put({
      ...inv,
      items: has ? inv.items.filter((x) => x !== id) : [...inv.items, id],
    });
  };

  if (places.length === 0) return null;

  const presets = [...EQUIPMENT_PRESETS].sort(
    (a, b) => Number(b.location === place) - Number(a.location === place),
  );

  return (
    <div className="qf-inv">
      {places.length > 1 && (
        <div className="qf-seg" role="tablist" aria-label="Lugar">
          {places.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={place === p}
              className="qf-seg-btn"
              onClick={() => setTab(p)}
            >
              {PLACE[p]}
              {inventories.some((i) => i.location === p) ? " ✓" : ""}
            </button>
          ))}
        </div>
      )}

      {inv?.derived && (
        <p className="qf-note">
          Lo armamos con tu respuesta anterior («
          {EQUIPMENT_PRESETS.find((p) => p.id === inv.preset)?.label}»).
          Revísalo y ajústalo si hace falta.
        </p>
      )}

      <div className="qf-options" role="radiogroup" aria-label="Preajuste">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={inv?.preset === p.id}
            className="qf-option"
            data-compact=""
            onClick={() => choosePreset(p.id)}
          >
            <span className="qf-option-text">
              <span className="qf-option-title">{p.label}</span>
              <span className="qf-option-sub">{p.sub}</span>
            </span>
          </button>
        ))}
      </div>

      {inv && (
        <>
          <p className="qf-hint">
            {inv.items.length} de {catalog.length} aparatos marcados. Toca un
            grupo para revisarlo.
          </p>
          <div className="qf-groups">
            {EQUIPMENT_GROUPS.map((g) => {
              const items = catalog.filter((c) => c.group_id === g.id);
              if (items.length === 0) return null;
              const marked = items.filter((c) => inv.items.includes(c.id));
              return (
                <details key={g.id} className="qf-group">
                  <summary>
                    <span>{g.label}</span>
                    <span className="qf-group-count">
                      {marked.length}/{items.length}
                    </span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </summary>
                  <div className="qf-grid" data-wide="">
                    {items.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={inv.items.includes(c.id)}
                        className="qf-chip qf-eq-chip"
                        data-left=""
                        onClick={() => toggle(c.id)}
                      >
                        {/* El nombre ya va escrito: el dibujo es decorativo. */}
                        <span className="qf-eq-art">
                          <EquipmentArt id={c.id} size={34} decorative />
                        </span>
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>

          {place === "casa" &&
          (inv.items.includes("mancuernas") ||
            inv.items.includes("kettlebell")) ? (
            <div className="qf-inv-details">
              {inv.items.includes("mancuernas") && (
                <>
                  <label className="qf-time">
                    <span>Mancuerna más pesada</span>
                    <span className="qf-input-row">
                      <input
                        className="qf-input"
                        type="number"
                        inputMode="decimal"
                        min={1}
                        max={200}
                        step={0.5}
                        value={inv.maxDumbbellKg ?? ""}
                        onChange={(e) =>
                          put({
                            ...inv,
                            maxDumbbellKg:
                              e.target.value === ""
                                ? null
                                : Number(e.target.value),
                          })
                        }
                      />
                      <span className="qf-unit">kg</span>
                    </span>
                  </label>
                  <div
                    className="qf-seg"
                    role="radiogroup"
                    aria-label="Tipo de mancuernas"
                  >
                    {[
                      { v: false, label: "Fijas" },
                      { v: true, label: "Ajustables" },
                    ].map((o) => (
                      <button
                        key={o.label}
                        type="button"
                        role="radio"
                        aria-checked={inv.dumbbellsAdjustable === o.v}
                        className="qf-seg-btn"
                        onClick={() =>
                          put({ ...inv, dumbbellsAdjustable: o.v })
                        }
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {inv.items.includes("kettlebell") && (
                <label className="qf-time">
                  <span>Kettlebell más pesada</span>
                  <span className="qf-input-row">
                    <input
                      className="qf-input"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={200}
                      step={0.5}
                      value={inv.maxKettlebellKg ?? ""}
                      onChange={(e) =>
                        put({
                          ...inv,
                          maxKettlebellKg:
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                        })
                      }
                    />
                    <span className="qf-unit">kg</span>
                  </span>
                </label>
              )}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

/** «Gimnasio completo (61) · Casa con mancuernas (6)» para el resumen. */
export function inventorySummary(
  location: "gimnasio" | "casa" | "ambos" | undefined,
  inventories: Inventory[],
): string | undefined {
  const places = locationsFor(location);
  const parts = places.flatMap((l) => {
    const inv = inventories.find((i) => i.location === l);
    if (!inv) return [];
    const preset = EQUIPMENT_PRESETS.find((p) => p.id === inv.preset)?.label;
    // Con un solo lugar, el lugar ya está en la línea anterior del resumen.
    const where = places.length > 1 ? `${PLACE[l]}: ` : "";
    const from = inv.derived ? ", de tu respuesta anterior" : "";
    return [
      `${where}${preset ?? "a tu medida"} (${inv.items.length} aparatos${from})`,
    ];
  });
  return parts.length ? parts.join(" · ") : undefined;
}
