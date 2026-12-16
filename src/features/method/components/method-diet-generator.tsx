"use client";

import { MethodWarnings } from "./method-warnings";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  previewMethodDiet,
  saveMethodDiet,
  type DietPreview,
} from "@/features/method/diet-actions";
import { describeItem } from "@/features/method/lib/diet";
import { FormScreen } from "@/mobile/ui/form-screen";

const fmt = (n: number, d = 0) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

const PLAN = "/nutricion?vista=plan";

/** Equivalencias del método para cambiar sin recalcular (Plantillas). */
const EQUIVALENCES = [
  [
    "Carbohidrato (~30 g)",
    "107 g de arroz cocido · 150 g de papa · 145 g de camote · 97 g de maduro horneado · 44 g de avena · 73 g de pan integral · 2 tortillas de maíz · 1 banano grande · 127 g de frijoles",
  ],
  [
    "Proteína (~25 g)",
    "81 g de pollo cocido · 86 g de res magra · 96 g de tilapia · 96 g de atún en agua · 227 g de claras · 250 g de yogur griego 0 % · 1 scoop de whey",
  ],
  [
    "Grasa (~10 g)",
    "68 g de aguacate · 10 g de aceite · 20 g de mantequilla de maní · 2 huevos enteros",
  ],
] as const;

/**
 * Generar el plan de comida con el Método AMS (Guía §5): vista previa con
 * la tabla, la lista de control, meal prep, equivalencias y comer afuera; el
 * plan solo se guarda al tocar «Usar este plan».
 */
export function MethodDietGenerator({
  phone,
  aiAvailable,
}: {
  phone: boolean;
  aiAvailable: boolean;
}) {
  const [preview, setPreview] = useState<DietPreview | null>(null);
  const [pending, start] = useTransition();
  const [saving, startSave] = useTransition();
  const router = useRouter();

  const generate = (useAi: boolean) =>
    start(async () => {
      const r = await previewMethodDiet({ useAi });
      if ("error" in r) toast.error(r.error);
      else setPreview(r.preview);
    });

  const save = () =>
    preview &&
    startSave(async () => {
      const r = await saveMethodDiet({
        plan: preview.plan,
        source: preview.source,
        templateId: preview.templateId,
      });
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      toast.success("Listo: es tu plan activo.");
      router.push(PLAN);
    });

  const startButtons = (
    <div className="mdg-actions">
      {aiAvailable && (
        <button
          type="button"
          className={phone ? "m-btn m-press" : "mq-save mq-save"}
          data-variant="primary"
          disabled={pending}
          onClick={() => generate(true)}
        >
          {pending ? "Armando tu plan…" : "Armar con IA"}
        </button>
      )}
      <button
        type="button"
        className={phone ? "m-btn m-press" : "mdg-secondary"}
        data-variant={aiAvailable ? undefined : "primary"}
        disabled={pending}
        onClick={() => generate(false)}
      >
        {aiAvailable ? "Usar la plantilla del método" : "Armar mi plan"}
      </button>
    </div>
  );

  const body = !preview ? (
    <div className="mdg">
      <p className="mdg-lead">
        Arma un plan de un día con tus objetivos, lo que no comes, cómo cocinas,
        tu presupuesto y tu horario. Solo usa alimentos de la tabla del método y
        el código revisa la lista de control antes de mostrártelo. No se guarda
        hasta que lo aceptes.
      </p>
      {startButtons}
    </div>
  ) : (
    <Preview p={preview} phone={phone} />
  );

  const footer = preview ? (
    <div className="mdg-actions mdg-noprint">
      <button
        type="button"
        className={phone ? "m-btn m-press" : "mq-save mq-save"}
        data-variant="primary"
        data-block=""
        disabled={saving}
        onClick={save}
      >
        {saving ? "Guardando…" : "Usar este plan"}
      </button>
      <button
        type="button"
        className={phone ? "m-btn m-press" : "mdg-secondary"}
        disabled={pending}
        onClick={() => generate(preview.source === "ia")}
      >
        {pending ? "Armando…" : "Otra versión"}
      </button>
      <button
        type="button"
        className={phone ? "m-btn m-press" : "mdg-secondary"}
        onClick={() => window.print()}
      >
        Exportar PDF
      </button>
    </div>
  ) : null;

  if (phone)
    return (
      <FormScreen
        title="Plan con el Método AMS"
        back={PLAN}
        backLabel="Volver al plan"
      >
        {body}
        {footer}
      </FormScreen>
    );
  return (
    <div className="flex flex-col gap-6">
      {body}
      {footer}
    </div>
  );
}

function Preview({ p, phone }: { p: DietPreview; phone: boolean }) {
  const fatPct = (p.totals.f * 9 * 100) / p.totals.kcal;
  return (
    <div className="mdg method-doc">
      <p className="mdg-label">
        {p.source === "ia"
          ? "Plan creado por IA según el Método AMS"
          : `Plantilla ${p.templateId} del Método AMS (${p.templateName}), ajustada a ti`}
      </p>
      <p>
        Base: {p.templateId} {p.templateName}, porque {p.why}.
        {p.fallbackReason ? ` ${p.fallbackReason}` : ""}
      </p>
      {p.aiNote && <p>{p.aiNote}</p>}

      {/* Antes y después (AGENTS.md): el plan activo frente al nuevo, para
          decidir con las dos cifras a la vista. Nada cambia hasta «Usar
          este plan». */}
      {p.current && (
        <div className="mdg-compare" data-testid="dieta-antes-despues">
          <p className="mdg-label">Antes y después</p>
          <table>
            <thead>
              <tr>
                <th scope="col" />
                <th scope="col">Antes: {p.current.name}</th>
                <th scope="col">Después: este plan</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Calorías", p.current.kcal, p.totals.kcal, "kcal"],
                  ["Proteína", p.current.p, p.totals.p, "g"],
                  ["Carbohidratos", p.current.c, p.totals.c, "g"],
                  ["Grasa", p.current.f, p.totals.f, "g"],
                ] as const
              ).map(([label, before, after, unit]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>
                    {fmt(before)} {unit}
                  </td>
                  <td>
                    {fmt(after)} {unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {phone ? (
        <ol className="mdg-meals">
          {p.plan.meals.map((m, i) => {
            const t = p.mealTotals[i]!;
            return (
              <li key={i}>
                <p className="mdg-meal-head">
                  <strong>{m.name}</strong>
                  <span>{fmt(t.kcal)} kcal</span>
                </p>
                <ul>
                  {m.items.map((it, k) => (
                    <li key={k}>{describeItem(it)}</li>
                  ))}
                </ul>
                <p className="mdg-macros">
                  P {fmt(t.p)} g · C {fmt(t.c)} g · G {fmt(t.f)} g
                </p>
              </li>
            );
          })}
          <li>
            <p className="mdg-meal-head">
              <strong>Total</strong>
              <span>{fmt(p.totals.kcal)} kcal</span>
            </p>
            <p className="mdg-macros">
              P {fmt(p.totals.p)} g · C {fmt(p.totals.c)} g · G{" "}
              {fmt(p.totals.f)} g · fibra {fmt(p.totals.fiber)} g · grasa{" "}
              {fmt(fatPct)} %
            </p>
          </li>
        </ol>
      ) : (
        <div className="method-doc-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Comida</th>
                <th scope="col">Qué lleva</th>
                <th scope="col">kcal</th>
                <th scope="col">P</th>
                <th scope="col">C</th>
                <th scope="col">G</th>
              </tr>
            </thead>
            <tbody>
              {p.plan.meals.map((m, i) => {
                const t = p.mealTotals[i]!;
                return (
                  <tr key={i}>
                    <td>{m.name}</td>
                    <td>{m.items.map(describeItem).join(", ")}</td>
                    <td>{fmt(t.kcal)}</td>
                    <td>{fmt(t.p)}</td>
                    <td>{fmt(t.c)}</td>
                    <td>{fmt(t.f)}</td>
                  </tr>
                );
              })}
              <tr>
                <td>
                  <strong>Total</strong>
                </td>
                <td>
                  Fibra {fmt(p.totals.fiber)} g · grasa {fmt(fatPct)} %
                </td>
                <td>
                  <strong>{fmt(p.totals.kcal)}</strong>
                </td>
                <td>
                  <strong>{fmt(p.totals.p)}</strong>
                </td>
                <td>
                  <strong>{fmt(p.totals.c)}</strong>
                </td>
                <td>
                  <strong>{fmt(p.totals.f)}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <MethodWarnings warnings={p.warnings} extra={p.warningsExtra} />
      <p>
        Tu objetivo: {fmt(p.targets.calories)} kcal · {fmt(p.targets.proteinG)}{" "}
        g de proteína · {fmt(p.targets.carbohydrateG)} g de carbohidratos ·{" "}
        {fmt(p.targets.fatG)} g de grasa.
      </p>
      <p>{p.proteinNote}</p>

      {p.sodium && (
        <p className="mdg-salt" role="note" data-testid="aviso-sal-cocina">
          <strong>Sodio por tu presión alta:</strong> el total de la lista no
          incluye la sal que agregas al cocinar o en la mesa. Úsala con medida.
          {p.sodium.missing.length > 0 &&
            ` Sin dato de sodio: ${p.sodium.missing.join(", ").toLowerCase()} (no se cuenta como cero).`}
        </p>
      )}

      <h3>Lista de control</h3>
      <ul className="mdg-checks">
        {p.checks.map((c) => (
          <li key={c.id} data-ok={c.ok ? "" : undefined}>
            <span aria-hidden>{c.ok ? "✓" : "!"}</span>{" "}
            <strong>{c.label}</strong>: {c.detail}
            {!c.ok && ` — ${c.fix}`}
          </li>
        ))}
      </ul>
      {p.excluded.length > 0 && (
        <p>
          Fuera de tu plan por lo que no comes:{" "}
          {p.excluded.join(", ").toLowerCase()}.
        </p>
      )}
      {p.templateNote && <p>{p.templateNote}</p>}

      {p.prep.length > 0 && (
        <>
          <h3>Meal prep para 3 días</h3>
          <div className="method-doc-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Alimento</th>
                  <th scope="col">Cocido</th>
                  <th scope="col">Crudo aprox.</th>
                </tr>
              </thead>
              <tbody>
                {p.prep.map((l) => (
                  <tr key={l.name}>
                    <td>{l.name}</td>
                    <td>{fmt(l.cookedG)} g</td>
                    <td>{l.rawG ? `${fmt(l.rawG)} g` : "igual"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h3>Cambiar sin recalcular</h3>
      <div className="method-doc-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Una porción de…</th>
              <th scope="col">Equivale a</th>
            </tr>
          </thead>
          <tbody>
            {EQUIVALENCES.map(([a, b]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Comer afuera</h3>
      <p>{p.eatingOut}</p>
    </div>
  );
}
