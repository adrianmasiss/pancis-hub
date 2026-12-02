import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";

export const metadata: Metadata = { title: "No encontrada" };

/**
 * La 404 de la app. Sin ella, Next pinta la suya («404 | This page could not
 * be found.»), en inglés y con su letra. También la usan las páginas que
 * llaman a `notFound()` (una receta o una sesión que ya no existen).
 */
export default function NotFound() {
  return (
    <main className="pc-lost">
      <div className="pc-lost-shell">
        <div className="pc-lost-core">
          <BrandLogo variant="mark" height={34} className="pc-lost-mark" />
          <p className="pc-lost-eyebrow">Error 404</p>
          <h1 className="pc-lost-title">Esta página no existe</h1>
          <p className="pc-lost-text">
            Puede que el enlace sea viejo o que eso se haya borrado. Tu plan, tu
            rutina y tu progreso siguen donde los dejaste.
          </p>
          <div className="pc-lost-actions">
            <Link href="/" className="pc-lost-btn" data-primary="">
              Ir a Hoy
              <span className="pc-lost-btn-icon" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/nutricion" className="pc-lost-btn">
              Nutrición
            </Link>
            <Link href="/entrenamiento" className="pc-lost-btn">
              Entrenamiento
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
