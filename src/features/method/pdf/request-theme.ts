import { cookies } from "next/headers";
import { isPhone } from "@/lib/device";
import { PALETTE_STORAGE_KEY } from "@/lib/theme/apply";
import { PALETTE_NAMES, type PaletteName } from "@/lib/theme/palettes";
import { MOBILE_ACCENT_COOKIE, resolveMobileAccent } from "@/mobile/accent";
import {
  themeFromMobileAccent,
  themeFromPalette,
  type PdfTheme,
} from "./theme";

/**
 * El color del PDF para quien lo pide: en el teléfono, el acento de Perfil;
 * en la computadora, la paleta de Configuración. La ruta del PDF y la
 * pantalla para elegir plantilla usan esta misma función, así la vista
 * previa y el archivo salen del mismo color.
 */
export async function pdfThemeForRequest(): Promise<PdfTheme> {
  const jar = await cookies();
  if (await isPhone())
    return themeFromMobileAccent(
      resolveMobileAccent(jar.get(MOBILE_ACCENT_COOKIE)?.value),
    );
  const palette = jar.get(PALETTE_STORAGE_KEY)?.value;
  return themeFromPalette(
    PALETTE_NAMES.includes(palette as PaletteName)
      ? (palette as PaletteName)
      : "Pancis",
  );
}
