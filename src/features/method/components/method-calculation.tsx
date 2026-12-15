import type { MethodTargets } from "@/features/method/lib/targets";

const fmt = (n: number, d = 0) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

/**
 * «Cómo se calculó» (Guía §4): la tabla paso · cálculo · resultado, la
 * comparación con y sin la cuota de pasos y, en déficit, la línea de tiempo
 * hasta el rango ideal de su sexo. Plegado por defecto: el resultado va primero y esto es
 * el porqué. Toma el color del texto que lo rodea (usa `.method-doc`), así
 * que sirve en el teléfono y en la computadora.
 */
export function MethodCalculation({ targets: t }: { targets: MethodTargets }) {
  const { withSteps, withoutSteps } = t.stepsComparison;
  const sameScenario =
    withSteps.maintenanceKcal === withoutSteps.maintenanceKcal;
  return (
    <details className="method-calc">
      <summary>Cómo se calculó</summary>
      <div className="method-doc" style={{ fontSize: 13 }}>
        <div className="method-doc-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Paso</th>
                <th scope="col">Cálculo</th>
                <th scope="col">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {t.steps.map((s) => (
                <tr key={s.paso}>
                  <td>{s.paso}</td>
                  <td>{s.calculo}</td>
                  <td>{s.resultado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>Factor {t.factorReason}</strong>
        </p>

        {!sameScenario && (
          <>
            <p>
              Lo que cambian los pasos (por eso son parte del plan, no un
              extra):
            </p>
            <div className="method-doc-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col" aria-label="Concepto" />
                    <th scope="col">Con la cuota de pasos</th>
                    <th scope="col">Sin cuota de pasos</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Mantenimiento</td>
                    <td>{fmt(withSteps.maintenanceKcal)}</td>
                    <td>{fmt(withoutSteps.maintenanceKcal)}</td>
                  </tr>
                  <tr>
                    <td>Tu plan</td>
                    <td>{fmt(withSteps.calories)}</td>
                    <td>{fmt(withoutSteps.calories)}</td>
                  </tr>
                  <tr>
                    <td>Carbohidratos</td>
                    <td>{withSteps.carbohydrateG} g</td>
                    <td>{withoutSteps.carbohydrateG} g</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {t.timeline && (
          <p>
            <strong>
              Hasta el {t.timeline.idealPct[0]}–{t.timeline.idealPct[1]} %:
            </strong>{" "}
            tu masa magra es ~{fmt(t.timeline.leanMassKg, 1)} kg, así que el{" "}
            {t.timeline.idealPct[1]} % es ~{fmt(t.timeline.target12Kg, 1)} kg y
            el {t.timeline.idealPct[0]} % ~{fmt(t.timeline.target10Kg, 1)} kg.
            Bajando {fmt(t.timeline.weeklyLossKg.min, 1)}–
            {fmt(t.timeline.weeklyLossKg.max, 1)} kg por semana son unas{" "}
            {t.timeline.weeks.min}–{t.timeline.weeks.max} semanas. Se revisa
            cada 2 semanas con tu promedio de peso y cintura.
          </p>
        )}
        <p style={{ opacity: 0.7 }}>
          Reglas del Método AMS, versión {t.rulesVersion}.
        </p>
      </div>
    </details>
  );
}
