import path from "node:path";
import sharp from "sharp";

/**
 * El logo de Pancis Hub pintado con el color de la persona. Se parte de la
 * silueta de `public/logo-dark.png` (como hace `.brand-artwork` en la app) y
 * se pintan sus tres piezas: el símbolo PH y «Hub» con el acento, «Pancis»
 * con el color del texto. El eslogan queda fuera. Medidas en px del PNG
 * original (1173×220), sacadas de su canal alfa.
 */
const SRC = path.join(process.cwd(), "public", "logo-dark.png");
const MARK = { left: 4, top: 4, width: 224, height: 212 };
const PANCIS = { left: 306, top: 57, width: 514, height: 111 };
const HUB = { left: 871, top: 57, width: 298, height: 111 };
/** Separación entre el símbolo y la palabra, y entre «Pancis» y «Hub». */
const GAP = 70;
const WORD_GAP = 52;

async function tint(
  region: { left: number; top: number; width: number; height: number },
  color: string,
): Promise<Buffer> {
  const alpha = await sharp(SRC)
    .extract(region)
    .ensureAlpha()
    .extractChannel("alpha")
    .toBuffer();
  return sharp({
    create: {
      width: region.width,
      height: region.height,
      channels: 3,
      background: color,
    },
  })
    .joinChannel(alpha)
    .png()
    .toBuffer();
}

const cache = new Map<string, Promise<Buffer>>();

/** PNG del logo completo (símbolo + «Pancis Hub»), 2× para imprimir nítido. */
export function brandLogo(accent: string, text: string): Promise<Buffer> {
  const key = `${accent}|${text}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = (async () => {
      const [mark, pancis, hub] = await Promise.all([
        tint(MARK, accent),
        tint(PANCIS, text),
        tint(HUB, accent),
      ]);
      const wordTop = Math.round((MARK.height - PANCIS.height) / 2);
      const width = MARK.width + GAP + PANCIS.width + WORD_GAP + HUB.width;
      return sharp({
        create: {
          width,
          height: MARK.height,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .composite([
          { input: mark, left: 0, top: 0 },
          { input: pancis, left: MARK.width + GAP, top: wordTop },
          {
            input: hub,
            left: MARK.width + GAP + PANCIS.width + WORD_GAP,
            top: wordTop,
          },
        ])
        .png()
        .toBuffer();
    })();
    cache.set(key, hit);
  }
  return hit;
}

/** Solo el símbolo PH, para sellos y pies de página. */
export function brandMark(accent: string): Promise<Buffer> {
  const key = `mark|${accent}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = tint(MARK, accent);
    cache.set(key, hit);
  }
  return hit;
}

/** Proporción ancho/alto del logo completo, para dimensionarlo en el PDF. */
export const LOGO_RATIO =
  (MARK.width + GAP + PANCIS.width + WORD_GAP + HUB.width) / MARK.height;
export const MARK_RATIO = MARK.width / MARK.height;
