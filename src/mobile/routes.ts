import {
  Dumbbell,
  Home,
  Sparkles,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from "lucide-react";

/**
 * Barra inferior de la vista movil: los cuatro destinos del diseño mas «Hoy»,
 * que el usuario pidio conservar (oct 2026).
 */
export type MobileNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const MOBILE_NAV: readonly MobileNavItem[] = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/entrenamiento", label: "Entrenar", icon: Dumbbell },
  { href: "/asistente", label: "Copiloto", icon: Sparkles },
  { href: "/nutricion", label: "Nutrición", icon: Utensils },
  { href: "/progreso", label: "Progreso", icon: TrendingUp },
];

/**
 * Rutas que ya tienen pantalla movil propia. Las demas siguen, en telefono,
 * con el acomodo de `movil.css` sobre los componentes de escritorio hasta que
 * se porten. Cada `page.tsx` de esta lista se bifurca con `isPhone()`.
 */
const MOBILE_READY: readonly RegExp[] = [
  /^\/$/,
  /^\/entrenamiento(\/|$)/,
  /^\/nutricion$/,
  // Alta de alimentos, revision de fuentes y subir el plan: pantallas
  // moviles propias (FormScreen).
  /^\/nutricion\/alimentos(\/|$)/,
  /^\/nutricion\/dieta$/,
  /^\/asistente$/,
  // La biblioteca de evidencia, dentro del marco movil (sin el anillo 3D).
  // Paso 8: la Base científica también (se bifurca con `isPhone()`).
  /^\/evidencia(\/metodo|\/ciencia)?$/,
  /^\/progreso$/,
  /^\/configuracion(\/metodo)?$/,
  /^\/nutricion\/(generar|chat|pdf)$/,
  // Nov 2026: las cuatro que seguian cayendo al armazon de escritorio.
  /^\/recetas(\/|$)/,
  /^\/despensa$/,
  /^\/academia(\/|$)/,
  /^\/historial$/,
];

export function isMobileReady(pathname: string): boolean {
  return MOBILE_READY.some((re) => re.test(pathname));
}

export function isActiveMobileRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Donde se montan los sheets: dentro de `.m-app`, para heredar sus tokens. */
export const MOBILE_PORTAL_ID = "m-portal";
