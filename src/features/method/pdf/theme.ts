import { MOBILE_ACCENTS, type MobileAccent } from "@/mobile/accent";
import { PALETTES, type PaletteName } from "@/lib/theme/palettes";

/**
 * Colores del PDF del plan, sacados del color que la persona eligió en la
 * app: el acento del teléfono (Perfil) o la paleta de escritorio
 * (Configuración). El PDF se imprime en papel, así que además del relleno
 * vivo (`fill`) lleva una tinta legible sobre blanco (`ink`).
 */
export type PdfTheme = {
  /** Nombre del color, para el pie del PDF. */
  label: string;
  /** El acento tal cual, para fondos oscuros y bloques de color. */
  fill: string;
  /** Texto sobre `fill`. */
  onFill: string;
  /** El acento como texto o línea sobre blanco (contraste ≥ 4.5:1). */
  ink: string;
  /** Tinte muy suave del acento para fondos claros. */
  soft: string;
  /** Tinte del acento sobre el carbón de la plantilla nocturna. */
  softDark: string;
};

function hex(c: string): [number, number, number] {
  const h = c.replace("#", "");
  const n = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((x) => x + x)
          .join("")
      : h.slice(0, 6),
    16,
  );
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mezcla `a` con `b` (`t` = cuánto de `a`), como color-mix en sRGB. */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const to = (x: number, y: number) =>
    Math.round(x * t + y * (1 - t))
      .toString(16)
      .padStart(2, "0");
  return `#${to(r1, r2)}${to(g1, g2)}${to(b1, b2)}`;
}

function luminance(c: string): number {
  const [r, g, b] = hex(c).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Contraste WCAG entre dos colores. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

/** Oscurece `c` hasta que se lea sobre blanco. */
function inkOnWhite(c: string): string {
  let ink = c;
  for (let i = 0; i < 20 && contrast(ink, "#FFFFFF") < 4.5; i++)
    ink = mix(ink, "#000000", 0.9);
  return ink;
}

export const PDF_CARBON = "#141416";

function build(
  label: string,
  fill: string,
  onFill: string,
  ink: string,
): PdfTheme {
  return {
    label,
    fill,
    onFill,
    ink: inkOnWhite(ink),
    soft: mix(fill, "#FFFFFF", 0.12),
    softDark: mix(fill, PDF_CARBON, 0.16),
  };
}

export function themeFromMobileAccent(accent: MobileAccent): PdfTheme {
  const a = MOBILE_ACCENTS[accent];
  return build(a.label, a.fill, a.onFill, a.inkLight);
}

/**
 * La paleta de escritorio por su muestra (el color que se ve al elegirla):
 * en modo claro algunas cambian el acento por otro tono (Pancis pasa del
 * naranja a un berenjena), y el PDF tiene que verse del color elegido.
 */
export function themeFromPalette(name: PaletteName): PdfTheme {
  const fill = PALETTES[name].swatch;
  const onFill =
    contrast(fill, "#111113") >= contrast(fill, "#FFFFFF")
      ? "#111113"
      : "#FFFFFF";
  return build(name, fill, onFill, fill);
}
