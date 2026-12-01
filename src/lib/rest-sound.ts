/**
 * Sonido de fin de descanso: se sintetiza con Web Audio (sin archivos que
 * descargar) y cada quien elige el suyo en Perfil › Notificaciones. La
 * elección vive en este teléfono.
 *
 * Límites del navegador:
 * - iPhone sólo deja sonar audio después de un toque en la página: `unlock()`
 *   se llama en el primer toque de la sesión y deja el contexto listo.
 * - Con el interruptor de silencio del iPhone puesto, Web Audio no suena.
 * - Con la app en segundo plano el sonido es el de la notificación del
 *   sistema; la web no puede elegirlo.
 */

export const REST_SOUND_KEY = "pancis:sonido-descanso";

export type RestSound = "campana" | "arpegio" | "doble" | "gong" | "ninguno";

export const REST_SOUNDS: { id: RestSound; label: string; hint: string }[] = [
  { id: "campana", label: "Campana", hint: "Clara y corta" },
  { id: "arpegio", label: "Arpegio", hint: "Tres notas que suben" },
  { id: "doble", label: "Doble pitido", hint: "Como un cronómetro" },
  { id: "gong", label: "Gong", hint: "Grave y suave" },
  { id: "ninguno", label: "Sin sonido", hint: "Sólo vibración y aviso" },
];

const DEFAULT: RestSound = "campana";

export function getRestSound(): RestSound {
  try {
    const v = localStorage.getItem(REST_SOUND_KEY);
    if (REST_SOUNDS.some((s) => s.id === v)) return v as RestSound;
  } catch {
    /* Sin almacenamiento: el de siempre. */
  }
  return DEFAULT;
}

export function setRestSound(sound: RestSound) {
  try {
    localStorage.setItem(REST_SOUND_KEY, sound);
  } catch {
    /* Sin almacenamiento la elección dura hasta recargar. */
  }
}

let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
  }
  return ctx;
}

/** Deja el audio listo; llamarlo dentro de un toque del usuario. */
export function unlockAudio() {
  const c = context();
  if (c && c.state === "suspended") void c.resume();
}

/** Una nota con ataque rápido y caída exponencial. */
function nota(
  c: AudioContext,
  freq: number,
  start: number,
  dur: number,
  vol = 0.25,
  type: OscillatorType = "sine",
) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = c.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const SINTESIS: Record<
  Exclude<RestSound, "ninguno">,
  (c: AudioContext) => void
> = {
  campana: (c) => {
    // Fundamental y parciales inarmónicos: suena a metal, no a pitido.
    nota(c, 1046.5, 0, 1.4, 0.22);
    nota(c, 2093, 0, 0.9, 0.08);
    nota(c, 2793, 0, 0.5, 0.04);
    nota(c, 1046.5, 0.35, 1.2, 0.14);
  },
  arpegio: (c) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      nota(c, f, i * 0.12, 0.45, 0.2, "triangle"),
    );
  },
  doble: (c) => {
    nota(c, 880, 0, 0.18, 0.25, "square");
    nota(c, 880, 0.22, 0.18, 0.25, "square");
  },
  gong: (c) => {
    nota(c, 196, 0, 2.2, 0.3);
    nota(c, 392.5, 0, 1.4, 0.1);
    nota(c, 587, 0, 0.8, 0.05);
  },
};

/** Toca el sonido elegido (o el que se pase, para escucharlo antes). */
export function playRestSound(sound: RestSound = getRestSound()) {
  if (sound === "ninguno") return;
  try {
    const c = context();
    if (!c) return;
    if (c.state === "suspended") void c.resume();
    SINTESIS[sound](c);
  } catch {
    /* Sin audio, queda la vibración y el aviso en pantalla. */
  }
}
