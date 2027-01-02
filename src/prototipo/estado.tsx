"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/**
 * Estado del prototipo. Vive solo en este navegador (localStorage): el
 * prototipo no lee ni escribe la base. El panel de prueba lo cambia.
 */
export type SeccionId = "hoy" | "entrenar" | "nutricion" | "progreso" | "tu";
export type EstadoSeccion = "normal" | "cargando" | "error" | "vacio";

export const SECCIONES: { id: SeccionId; nombre: string }[] = [
  { id: "hoy", nombre: "Hoy" },
  { id: "entrenar", nombre: "Entrenar" },
  { id: "nutricion", nombre: "Nutrición" },
  { id: "progreso", nombre: "Progreso" },
  { id: "tu", nombre: "Tú" },
];

/** Las piezas del paso 2 que tienen diseños para elegir (panel de prueba). */
export type DisenoId =
  "cambiar" | "cardio" | "opciones" | "explorar" | "copiloto" | "primeruso";
export type Variante = "actual" | "a" | "b";
/** Piel de los componentes (paso 4): cómo se ven, no cómo se ordenan. */
export type Piel = "actual" | "spotify" | "netflix" | "disney";
/** Propuesta de movimiento y detalle (paso 5): cómo responde, no qué hace. */
export type Mov = "actual" | "pulso" | "luz" | "cinetico";
/**
 * Paso 6: rediseños de las piezas elegidas. «Elegido» es el diseño del paso 3;
 * las otras tres son direcciones nuevas de la misma pieza, con el mismo uso.
 */
export type AcabadoId =
  "cambiar" | "cardio" | "opciones" | "explorar" | "primeruso";
export type Acabado = "elegido" | "aurora" | "monolito" | "relieve";
/** Cámara lenta para revisar el movimiento (solo prototipo). */
export type Lento = "1" | "0.5" | "0.25";

export type PasoId = "perfil" | "rutina" | "plan" | "peso" | "sesion";

type Datos = {
  cuenta: "datos" | "nueva";
  sinConexion: boolean;
  porEnviar: number;
  secciones: Record<SeccionId, EstadoSeccion>;
  pistas: string[];
  pasos: Record<PasoId, boolean>;
  comidas: string[];
  aguaMl: number;
  peso: number | null;
  /** Lo hecho del cuestionario (se guarda paso a paso). */
  cuestionario: { paso: number; respuestas: Record<string, string> };
  rutinaActiva: string;
  favoritos: string[];
  disenos: Record<DisenoId, Variante>;
  piel: Piel;
  mov: Mov;
  lento: Lento;
  acabados: Record<AcabadoId, Acabado>;
  /** Cardio registrado esta semana (solo en el prototipo). */
  cardio: { tipo: string; min: number }[];
};

const INICIAL: Datos = {
  cuenta: "datos",
  sinConexion: false,
  porEnviar: 0,
  secciones: {
    hoy: "normal",
    entrenar: "normal",
    nutricion: "normal",
    progreso: "normal",
    tu: "normal",
  },
  pistas: [],
  pasos: { perfil: true, rutina: true, plan: true, peso: true, sesion: true },
  comidas: [],
  aguaMl: 0,
  peso: null,
  cuestionario: { paso: 1, respuestas: {} },
  rutinaActiva: "r1",
  favoritos: [],
  // Lo que eligió el dueño en el paso 2 (1 ene 2027); el panel deja cambiarlo.
  disenos: {
    cambiar: "b",
    cardio: "b",
    opciones: "b",
    explorar: "a",
    copiloto: "actual",
    primeruso: "a",
  },
  piel: "actual",
  mov: "actual",
  lento: "1",
  acabados: {
    cambiar: "elegido",
    cardio: "elegido",
    opciones: "elegido",
    explorar: "elegido",
    primeruso: "elegido",
  },
  cardio: [],
};

const NUEVA: Partial<Datos> = {
  cuenta: "nueva",
  pistas: [],
  pasos: {
    perfil: true,
    rutina: false,
    plan: false,
    peso: false,
    sesion: false,
  },
  comidas: [],
  aguaMl: 0,
  peso: null,
};

const CLAVE = "pc-prototipo-v1";

type Hoja =
  | { tipo: "pendiente"; titulo: string; texto?: string }
  | { tipo: "preguntar"; seccion: string }
  | { tipo: "como"; seccion: SeccionId }
  | null;

type Contexto = Datos & {
  listo: boolean;
  set: (cambio: Partial<Datos> | ((d: Datos) => Partial<Datos>)) => void;
  /** «Sin conexión · N por enviar»: registrar algo sin red lo encola. */
  registrar: () => void;
  ponerCuenta: (cuenta: Datos["cuenta"]) => void;
  ponerConexion: (sinConexion: boolean) => void;
  ponerSeccion: (id: SeccionId, estado: EstadoSeccion) => void;
  reiniciarPrimerUso: () => void;
  vacio: (id: SeccionId) => boolean;
  pistaVista: (id: string) => boolean;
  verPista: (id: string) => void;
  marcarPaso: (id: PasoId) => void;
  hoja: Hoja;
  abrir: (h: Hoja) => void;
  /** Lo que aún no tiene pantalla: abre la hoja «En el prototipo». */
  pendiente: (titulo: string, texto?: string) => void;
  /** «Todo enviado», un momento después de volver la red. */
  enviado: boolean;
};

const Ctx = createContext<Contexto | null>(null);

export function usePrototipo(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePrototipo fuera de EstadoPrototipo");
  return c;
}

export function EstadoPrototipo({ children }: { children: React.ReactNode }) {
  const [d, setD] = useState<Datos>(INICIAL);
  const [listo, setListo] = useState(false);
  const [hoja, abrir] = useState<Hoja>(null);
  const [enviado, setEnviado] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(CLAVE);
      if (guardado) {
        const g = JSON.parse(guardado) as Datos;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- leer el almacenamiento solo puede pasar después de hidratar
        setD({
          ...INICIAL,
          ...g,
          disenos: { ...INICIAL.disenos, ...g.disenos },
          acabados: { ...INICIAL.acabados, ...g.acabados },
        });
      }
    } catch {
      /* Sin almacenamiento (privado): se queda el estado inicial. */
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(d));
    } catch {
      /* Igual que arriba: el prototipo sigue sin recordar. */
    }
  }, [d, listo]);

  const set = useCallback<Contexto["set"]>(
    (cambio) =>
      setD((prev) => ({
        ...prev,
        ...(typeof cambio === "function" ? cambio(prev) : cambio),
      })),
    [],
  );

  const valor = useMemo<Contexto>(
    () => ({
      ...d,
      listo,
      set,
      registrar: () =>
        setD((p) => (p.sinConexion ? { ...p, porEnviar: p.porEnviar + 1 } : p)),
      ponerCuenta: (cuenta) =>
        setD((p) =>
          cuenta === "nueva"
            ? { ...p, ...NUEVA }
            : { ...p, cuenta, pasos: INICIAL.pasos },
        ),
      ponerConexion: (sinConexion) => {
        window.clearTimeout(timer.current);
        setD((p) => ({ ...p, sinConexion, porEnviar: sinConexion ? 2 : 0 }));
        if (!sinConexion) {
          setEnviado(true);
          timer.current = window.setTimeout(() => setEnviado(false), 2600);
        } else setEnviado(false);
      },
      ponerSeccion: (id, estado) =>
        setD((p) => ({ ...p, secciones: { ...p.secciones, [id]: estado } })),
      reiniciarPrimerUso: () =>
        setD((p) => ({
          ...p,
          ...NUEVA,
          pasos: { ...NUEVA.pasos!, perfil: false },
          cuestionario: INICIAL.cuestionario,
          secciones: INICIAL.secciones,
        })),
      vacio: (id) => d.cuenta === "nueva" || d.secciones[id] === "vacio",
      pistaVista: (id) => d.pistas.includes(id),
      verPista: (id) =>
        setD((p) =>
          p.pistas.includes(id) ? p : { ...p, pistas: [...p.pistas, id] },
        ),
      marcarPaso: (id) =>
        setD((p) => ({ ...p, pasos: { ...p.pasos, [id]: true } })),
      hoja,
      abrir,
      pendiente: (titulo, texto) => abrir({ tipo: "pendiente", titulo, texto }),
      enviado,
    }),
    [d, listo, set, hoja, enviado],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
