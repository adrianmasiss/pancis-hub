"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ActionButton } from "@/components/ui/action";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ChoicePills,
  FormGroup,
  MetricField,
} from "@/components/shared/form-kit";
import {
  clearDayAdjustment,
  saveDayAdjustment,
} from "@/features/method/day-adjustment-actions";
import { alcoholGrams } from "@/features/method/lib/day-adjustments";
import type { DayAdjustmentView } from "@/features/nutrition/queries";
import reglas from "@/features/method/reglas.json";

/** Actividades del Compendio 2024 que tiene `reglas.json`, en palabras. */
const ACTIVIDADES: { value: keyof typeof reglas.valores.met; label: string }[] =
  [
    { value: "futbol_casual", label: "Fútbol" },
    { value: "baloncesto", label: "Baloncesto" },
    { value: "tenis", label: "Tenis" },
    { value: "padel", label: "Pádel" },
    { value: "correr_8_kmh", label: "Trotar" },
    { value: "correr_9_7_kmh", label: "Correr" },
    { value: "bici_estatica", label: "Bici" },
    { value: "eliptica_moderada", label: "Elíptica" },
    { value: "caminata_5_6_kmh", label: "Caminata rápida" },
    {
      value: "caminata_inclinada_6_10",
      label: "Caminata en subida (6 a 10 % de pendiente)",
    },
    { value: "intervalos_moderado", label: "Intervalos" },
    { value: "circuito_moderado", label: "Circuito" },
  ];

const [LO, HI] = reglas.valores.gasto_extra_cuenta_pct.map((x) =>
  Math.round(x * 100),
);

type Open = "extra" | "alcohol" | null;

/**
 * «Hoy» · ajustes por día (§4.6): dos opciones simples que cambian solo las
 * metas de hoy y muestran el cambio. El objetivo guardado no se toca. El
 * copiloto usará lo mismo en el paso 7.
 */
export function DayAdjustmentCard({
  adjustment,
  phone = false,
}: {
  adjustment: DayAdjustmentView;
  phone?: boolean;
}) {
  const [open, setOpen] = useState<Open>(null);
  const [pending, start] = useTransition();
  const r = adjustment.record;
  const hasExtra = Boolean(r?.extraMet || r?.extraWatchKcal);
  const hasAlcohol = Boolean(r?.alcoholG);

  const quitar = (kind: "extra" | "alcohol") =>
    start(async () => {
      const res = await clearDayAdjustment({ kind });
      if ("error" in res) toast.error(res.error);
    });

  return (
    <section
      className={phone ? "m-card day-adjust" : "day-adjust"}
      aria-labelledby="day-adjust-title"
    >
      <h2 id="day-adjust-title" className="day-adjust-title">
        Ajustes de hoy
      </h2>
      <div className="day-adjust-actions">
        <button
          type="button"
          className="day-adjust-chip"
          aria-pressed={hasExtra}
          onClick={() => setOpen("extra")}
        >
          Hice deporte extra
        </button>
        <button
          type="button"
          className="day-adjust-chip"
          aria-pressed={hasAlcohol}
          onClick={() => setOpen("alcohol")}
        >
          Tomé alcohol
        </button>
      </div>

      {adjustment.changes.length > 0 || adjustment.notes.length > 0 ? (
        <>
          <ul
            className="day-adjust-changes"
            aria-label="Cambio en tus metas de hoy"
          >
            {adjustment.changes.map((c) => (
              <li key={c.key}>
                <span>{c.label}</span>
                <span className="day-adjust-delta">
                  <s>{c.from}</s> → <strong>{c.to}</strong>
                  {c.key === "calories" ? " kcal" : " g"}
                </span>
              </li>
            ))}
          </ul>
          <ul className="method-warnings">
            {r?.auto && (
              <li data-level="info" data-testid="deporte-del-dia">
                Hoy es día de tu deporte: lo sumamos solo. Si no jugaste,
                quítalo.
              </li>
            )}
            {adjustment.notes.map((n) => (
              <li key={n} data-level="info">
                {n}
              </li>
            ))}
          </ul>
          <div className="day-adjust-undo">
            {hasExtra && (
              <button
                type="button"
                disabled={pending}
                onClick={() => quitar("extra")}
              >
                {r?.auto ? "Hoy no hice deporte" : "Quitar deporte extra"}
              </button>
            )}
            {hasAlcohol && (
              <button
                type="button"
                disabled={pending}
                onClick={() => quitar("alcohol")}
              >
                Quitar alcohol
              </button>
            )}
          </div>
        </>
      ) : (
        <p className="day-adjust-hint">
          Solo cambian las metas de hoy; tu plan no se toca.
        </p>
      )}

      <ExtraDialog open={open === "extra"} onClose={() => setOpen(null)} />
      <AlcoholDialog open={open === "alcohol"} onClose={() => setOpen(null)} />
    </section>
  );
}

function ExtraDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"actividad" | "reloj">("actividad");
  const [met, setMet] =
    useState<(typeof ACTIVIDADES)[number]["value"]>("futbol_casual");
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => Math.round(Number(f.get(k)));
    const extra =
      mode === "reloj"
        ? { watchKcal: n("watchKcal") }
        : { met, minutes: n("minutes") };
    start(async () => {
      const res = await saveDayAdjustment({ kind: "extra", extra });
      if ("error" in res) toast.error(res.error);
      else onClose();
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Hice deporte extra</DialogTitle>
          <DialogDescription>
            Cuenta solo el {LO}–{HI} % del gasto, porque las estimaciones suelen
            pasarse. Se suma casi todo en carbohidratos, solo hoy.
          </DialogDescription>
        </DialogHeader>
        <form id="day-extra-form" onSubmit={onSubmit} className="grid gap-3">
          <ChoicePills
            label="Cómo lo sabes"
            value={mode}
            onChange={setMode}
            options={[
              { value: "actividad", label: "Elijo la actividad" },
              { value: "reloj", label: "Lo marca mi reloj" },
            ]}
          />
          {mode === "actividad" ? (
            <FormGroup title="Actividad">
              <ChoicePills
                label="Qué hiciste"
                value={met}
                onChange={setMet}
                options={ACTIVIDADES}
              />
              <MetricField
                lead
                label="Duración"
                unit="min"
                name="minutes"
                min={5}
                max={600}
                step={5}
                required
              />
            </FormGroup>
          ) : (
            <FormGroup title="Reloj o app">
              <MetricField
                lead
                label="Gasto que marca"
                unit="kcal"
                name="watchKcal"
                min={1}
                max={5000}
                required
              />
            </FormGroup>
          )}
        </form>
        <DialogFooter>
          <ActionButton
            family="save"
            loading={pending}
            className="w-full"
            type="submit"
            form="day-extra-form"
            disabled={pending}
          >
            Ajustar mis metas de hoy
          </ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AlcoholDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [pending, start] = useTransition();
  const [ml, setMl] = useState("");
  const [pct, setPct] = useState("");
  const [count, setCount] = useState("1");
  const grams =
    Number(ml) > 0 && Number(pct) > 0 && Number(count) > 0
      ? alcoholGrams(Number(ml), Number(pct), Number(count))
      : null;

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!grams) return;
    start(async () => {
      const res = await saveDayAdjustment({ kind: "alcohol", alcoholG: grams });
      if ("error" in res) toast.error(res.error);
      else onClose();
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Tomé alcohol</DialogTitle>
          <DialogDescription>
            El alcohol aporta {reglas.valores.alcohol_kcal_g} kcal por gramo. Se
            descuenta de carbohidratos y grasa de hoy, nunca de la proteína. Los
            datos están en la etiqueta.
          </DialogDescription>
        </DialogHeader>
        <form id="day-alcohol-form" onSubmit={onSubmit} className="grid gap-3">
          <FormGroup title="Bebida">
            <div className="pc-metrics">
              <MetricField
                lead
                label="Cada una"
                unit="ml"
                min={1}
                max={2000}
                required
                value={ml}
                onChange={(e) => setMl(e.target.value)}
              />
              <MetricField
                label="Alcohol"
                unit="%"
                min={0.1}
                max={80}
                step={0.1}
                required
                value={pct}
                onChange={(e) => setPct(e.target.value)}
              />
              <MetricField
                label="Cuántas"
                min={1}
                max={20}
                required
                value={count}
                onChange={(e) => setCount(e.target.value)}
              />
            </div>
          </FormGroup>
          <p className="day-adjust-hint" aria-live="polite">
            {grams
              ? `≈ ${String(grams).replace(".", ",")} g de alcohol · ${Math.round(grams * reglas.valores.alcohol_kcal_g)} kcal`
              : "Pon los mililitros y el % de la etiqueta."}
          </p>
        </form>
        <DialogFooter>
          <ActionButton
            family="save"
            loading={pending}
            className="w-full"
            type="submit"
            form="day-alcohol-form"
            disabled={pending || !grams}
          >
            Ajustar mis metas de hoy
          </ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
