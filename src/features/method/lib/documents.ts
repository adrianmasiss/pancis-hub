/**
 * Los documentos del Método AMS como lectura dentro de la app (Evidencia ›
 * Método AMS). Es el mismo texto que usa la IA, partido por sus títulos de
 * nivel 2 para leerlo por partes. La guía de personalización explica cómo la
 * app aplica el método; se lee aquí pero no va a la IA.
 */
import {
  BASE_MD,
  CIENTIFICA_MD,
  GUIA_MD,
  PLANTILLAS_MD,
} from "../knowledge/content.generated";
import { normalize } from "./knowledge";
import { plainText } from "./markdown";

export type MethodDocId = "base" | "plantillas" | "cientifica" | "guia";

export type MethodDocSection = {
  /** Estable dentro del documento: sale del título. */
  id: string;
  title: string;
  md: string;
};

export type MethodDoc = {
  id: MethodDocId;
  title: string;
  description: string;
  sections: MethodDocSection[];
};

const slug = (s: string) =>
  normalize(plainText(s))
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);

/** Parte por «## »; lo que va antes del primero es la presentación. */
export function splitDoc(md: string): MethodDocSection[] {
  const sections: MethodDocSection[] = [];
  let title = "Presentación";
  let lines: string[] = [];
  const flush = () => {
    // Sin la raya «---» con que el documento separa las secciones.
    const body = lines
      .join("\n")
      .trim()
      .replace(/(^|\n)-{3,}\s*$/, "")
      .trim();
    if (body.replace(/^-{3,}$/gm, "").trim())
      sections.push({ id: slug(title) || "inicio", title, md: body });
  };
  let fence = false;
  for (const line of md.split("\n")) {
    if (/^```/.test(line)) fence = !fence;
    if (fence || /^```/.test(line)) {
      lines.push(line);
      continue;
    }
    if (/^# /.test(line)) continue;
    const h = /^## (.+)$/.exec(line);
    if (h) {
      flush();
      title = plainText(h[1]!.trim());
      lines = [];
    } else lines.push(line);
  }
  flush();
  return sections;
}

export const METHOD_DOCS: readonly MethodDoc[] = [
  {
    id: "base",
    title: "Base de conocimiento",
    description:
      "Principios, fases, cálculos, nutrición, entrenamiento, métricas y recuperación. Es la regla de todo lo que recomienda la app.",
    sections: splitDoc(BASE_MD),
  },
  {
    id: "plantillas",
    title: "Plantillas de rutinas y comidas",
    description:
      "Rutinas R1–R17, planes de comida D1–D17, alimentos base y equivalencias.",
    sections: splitDoc(PLANTILLAS_MD),
  },
  {
    id: "cientifica",
    title: "Base científica",
    description:
      "Respaldo de los documentos principales: cada recomendación con su nivel de evidencia (A, B, C o X) y las 67 reglas del creador contrastadas.",
    sections: splitDoc(CIENTIFICA_MD),
  },
  {
    id: "guia",
    title: "Guía de personalización",
    description:
      "Cómo la app aplica el método: preguntas, fase, cálculo, validación y ajustes cada 2 semanas.",
    sections: splitDoc(GUIA_MD),
  },
];

export function getMethodDoc(id: string | undefined): MethodDoc | undefined {
  return METHOD_DOCS.find((d) => d.id === id);
}

/** Para buscar en la lista: título y texto plano de cada sección. */
export function searchIndex() {
  return METHOD_DOCS.flatMap((d) =>
    d.sections.map((s) => ({
      doc: d.id,
      docTitle: d.title,
      id: s.id,
      title: s.title,
      text: normalize(`${s.title} ${plainText(s.md)}`),
    })),
  );
}
