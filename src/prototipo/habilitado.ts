/**
 * El prototipo de navegación (rama ux-prototipo) solo existe fuera de
 * producción. Lo decide una variable de entorno:
 *
 * - `VERCEL_ENV=production`: nunca, aunque alguien ponga `PROTOTIPO_UX=1`.
 * - `VERCEL_ENV=preview` (vistas previas de Vercel): sí.
 * - Local: con `next dev`, o con `PROTOTIPO_UX=1` en un build propio.
 *
 * No lee ni escribe la base: todo lo que muestra son datos de ejemplo.
 */
export function prototipoHabilitado(): boolean {
  if (process.env.VERCEL_ENV === "production") return false;
  if (process.env.VERCEL_ENV === "preview") return true;
  return (
    process.env.PROTOTIPO_UX === "1" || process.env.NODE_ENV === "development"
  );
}

export const PROTOTIPO_RUTA = "/prototipo";
