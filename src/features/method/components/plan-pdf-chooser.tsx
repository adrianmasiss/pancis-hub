import type { CSSProperties } from "react";
import { Download, Eye } from "lucide-react";
import {
  PDF_TEMPLATES,
  type PdfTemplateId,
} from "@/features/method/pdf/templates-list";
import type { PdfTheme } from "@/features/method/pdf/theme";

const HREF = "/api/plan/pdf";

/**
 * Elegir la plantilla del PDF del plan (Guía §5.4.6). Cada tarjeta lleva una
 * miniatura de la plantilla pintada con el color de la persona, «Ver» (lo
 * abre en otra pestaña) y «Descargar». Sirve en el teléfono y en la
 * computadora: los estilos `.pp-*` no dependen de ninguna de las dos.
 */
export function PlanPdfChooser({
  theme,
  planName,
  failed,
}: {
  theme: PdfTheme;
  planName: string;
  /** Plantilla que no se pudo armar (vuelve de la ruta con `?fallo=`). */
  failed?: string;
}) {
  const failedLabel = PDF_TEMPLATES.find((t) => t.id === failed)?.label;
  const vars = {
    "--pp-fill": theme.fill,
    "--pp-on-fill": theme.onFill,
    "--pp-ink": theme.ink,
    "--pp-soft": theme.soft,
  } as CSSProperties;
  return (
    <div className="pp" style={vars}>
      {failedLabel ? (
        <p className="pp-alert" role="alert">
          No se pudo armar el PDF {failedLabel}. Vuelve a intentarlo en un
          momento o prueba otra plantilla.
        </p>
      ) : null}
      <p className="pp-lede">
        Tu plan <strong>{planName}</strong> en PDF, con tu color{" "}
        <span className="pp-swatch" aria-hidden="true" />
        <strong>{theme.label}</strong>. Elige cómo lo quieres.
      </p>
      <ul className="pp-list">
        {PDF_TEMPLATES.map((t) => (
          <li key={t.id} className="pp-card">
            <Preview id={t.id} />
            <div className="pp-body">
              <h2 className="pp-title">{t.label}</h2>
              <p className="pp-desc">{t.description}</p>
              <div className="pp-actions">
                <a
                  className="pp-btn"
                  href={`${HREF}?plantilla=${t.id}&ver=1`}
                  target="_blank"
                  rel="noopener"
                >
                  <Eye size={15} aria-hidden="true" />
                  Ver
                </a>
                <a
                  className="pp-btn"
                  data-primary=""
                  href={`${HREF}?plantilla=${t.id}`}
                  download
                >
                  <Download size={15} aria-hidden="true" />
                  Descargar
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="pp-note">
        Incluye tus comidas con gramos y macros, el total del día, cocinar para
        3 días, equivalencias y cómo comer afuera. La plantilla Nevera es una
        sola hoja.
      </p>
    </div>
  );
}

/** Miniatura dibujada con CSS: misma composición que la plantilla. */
function Preview({ id }: { id: PdfTemplateId }) {
  const lines = (k: number) =>
    Array.from({ length: k }, (_, i) => <i key={i} className="pp-line" />);
  if (id === "nocturna")
    return (
      <div className="pp-paper" data-kind="nocturna" aria-hidden="true">
        <div className="pp-top">
          <i className="pp-logo" />
          <b className="pp-big">2.073</b>
        </div>
        <div className="pp-pills">
          <i />
          <i />
          <i />
        </div>
        {[0, 1, 2].map((k) => (
          <div key={k} className="pp-meal">
            <i className="pp-time" />
            {lines(2)}
          </div>
        ))}
      </div>
    );
  if (id === "nevera")
    return (
      <div className="pp-paper" data-kind="nevera" aria-hidden="true">
        <i className="pp-strip" />
        <div className="pp-grid">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="pp-tile">
              <i className="pp-time" />
              {lines(2)}
            </div>
          ))}
        </div>
        <i className="pp-bar" />
      </div>
    );
  return (
    <div className="pp-paper" data-kind="clasica" aria-hidden="true">
      <i className="pp-logo" />
      <i className="pp-h" />
      <i className="pp-rule" />
      {[0, 1].map((k) => (
        <div key={k} className="pp-table">
          <i className="pp-time" />
          {lines(3)}
          <i className="pp-line pp-total" />
        </div>
      ))}
    </div>
  );
}
