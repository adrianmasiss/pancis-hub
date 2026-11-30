/**
 * Normalización y emparejamiento de nombres de ejercicios entre fuentes.
 * Lo usan merge.ts y el script de la app que limpia duplicados.
 */
import {
  EQUIPMENT,
  EQUIPMENT_FAMILY,
  EQUIPMENT_UNKNOWN,
  MUSCLES,
  NAME_SYNONYMS,
  NO_SINGULAR,
  STOPWORDS,
} from "./vocab.ts";

// ──────────────────────────────────────────────────────── normalización

export const stripAccents = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");

function singular(word: string): string {
  if (word.length <= 3 || NO_SINGULAR.has(word) || word.endsWith("ss")) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.endsWith("es") && /(ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

/** Nombre → clave de comparación: tokens normalizados y ordenados. */
export function normalizeName(name: string): string {
  let s = stripAccents(name.toLowerCase())
    .replace(/['’]/g, "") // «farmer's» → «farmers», no «farmer s»
    .replace(/[^a-z0-9]+/g, " ");
  for (const [re, to] of NAME_SYNONYMS) s = s.replace(re, to);
  return s
    .split(/\s+/)
    .filter((t) => t && !STOPWORDS.has(t))
    .map(singular)
    .sort()
    .join(" ");
}

export const normEquipment = (e: string | null | undefined) =>
  e ? (EQUIPMENT[e.toLowerCase()] ?? e.toLowerCase()) : undefined;

const family = (e: string | undefined) => (e ? (EQUIPMENT_FAMILY[e] ?? e) : undefined);

/** Dos equipos son compatibles si son de la misma familia o uno no dice nada. */
export function equipmentCompatible(a: string | undefined, b: string | undefined) {
  if (!a || !b || EQUIPMENT_UNKNOWN.has(a) || EQUIPMENT_UNKNOWN.has(b)) return true;
  return family(a) === family(b);
}

export const normMuscles = (list: (string | null | undefined)[]) => {
  const out: string[] = [];
  for (const m of list) {
    if (!m) continue;
    const n = MUSCLES[m.toLowerCase().trim()] ?? m.toLowerCase().trim();
    if (!out.includes(n)) out.push(n);
  }
  return out;
};

/** Levenshtein con dos filas; similitud = 1 − distancia / largo mayor. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let cur = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j]! + 1,
        cur[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    [prev, cur] = [cur, prev];
  }
  return 1 - prev[b.length]! / Math.max(a.length, b.length);
}

/** Dos palabras son «la misma» con un error de tipeo («peacher», «squad»). */
const TOKEN_TYPO = 0.8;

/**
 * Dice suave por palabras: cada palabra de un lado se empareja, una sola
 * vez, con la más parecida del otro si llega a TOKEN_TYPO. Castiga lo que la
 * similitud por letras deja pasar: «side push up» y «push up wide» se
 * escriben casi igual, pero «side» no tiene pareja.
 */
export function tokenSimilarity(a: string, b: string): number {
  const ta = a.split(" ").filter(Boolean);
  const tb = b.split(" ").filter(Boolean);
  if (!ta.length || !tb.length) return 0;
  const used = new Set<number>();
  let matched = 0;
  for (const x of ta) {
    let best = -1;
    let bestScore = TOKEN_TYPO;
    tb.forEach((y, j) => {
      if (used.has(j)) return;
      const s = x === y ? 1 : similarity(x, y);
      if (s >= bestScore) {
        // Empate: la primera, para que sea determinista.
        if (s > bestScore || best === -1) {
          best = j;
          bestScore = s;
        }
      }
    });
    if (best >= 0) {
      used.add(best);
      matched++;
    }
  }
  return (2 * matched) / (ta.length + tb.length);
}

/** El parecido final: el menor de los dos, así ninguno compensa al otro. */
export const nameScore = (a: string, b: string) =>
  Math.min(similarity(a, b), tokenSimilarity(a, b));

export const round3 = (n: number) => Math.round(n * 1000) / 1000;

// ────────────────────────────────────────────────────────── emparejamiento

export type Overrides = {
  force?: { hasaneyldrm: string; yuhonas: string }[];
  block?: { hasaneyldrm: string; yuhonas: string }[];
};

export type Pair = { h: string; y: string; kind: "override" | "exact" | "fuzzy"; score: number };

type Named = { id: string; name: string; equipment: string | null };

export function match(
  h: Named[],
  y: Named[],
  overrides: Overrides,
  { threshold, doubtfulFrom }: { threshold: number; doubtfulFrom: number },
) {
  const hKey = new Map(h.map((e) => [e.id, normalizeName(e.name)]));
  const yKey = new Map(y.map((e) => [e.id, normalizeName(e.name)]));
  const hEq = new Map(h.map((e) => [e.id, normEquipment(e.equipment)]));
  const yEq = new Map(y.map((e) => [e.id, normEquipment(e.equipment)]));
  const blocked = new Set((overrides.block ?? []).map((p) => `${p.hasaneyldrm}|${p.yuhonas}`));
  const usedH = new Set<string>();
  const usedY = new Set<string>();
  const pairs: Pair[] = [];
  const warnings: string[] = [];

  // 1. Forzados a mano.
  for (const p of overrides.force ?? []) {
    if (!hKey.has(p.hasaneyldrm) || !yKey.has(p.yuhonas)) {
      warnings.push(`override con id inexistente: ${p.hasaneyldrm} | ${p.yuhonas}`);
      continue;
    }
    if (usedH.has(p.hasaneyldrm) || usedY.has(p.yuhonas)) {
      warnings.push(`override repetido: ${p.hasaneyldrm} | ${p.yuhonas}`);
      continue;
    }
    usedH.add(p.hasaneyldrm);
    usedY.add(p.yuhonas);
    pairs.push({ h: p.hasaneyldrm, y: p.yuhonas, kind: "override", score: 1 });
  }

  const ok = (hid: string, yid: string) =>
    !usedH.has(hid) &&
    !usedY.has(yid) &&
    !blocked.has(`${hid}|${yid}`) &&
    equipmentCompatible(hEq.get(hid), yEq.get(yid));

  // 2. Exactos por clave normalizada (en orden de id: determinista).
  const yByKey = new Map<string, string[]>();
  for (const e of y) yByKey.set(yKey.get(e.id)!, [...(yByKey.get(yKey.get(e.id)!) ?? []), e.id]);
  for (const e of h) {
    const yid = (yByKey.get(hKey.get(e.id)!) ?? []).find((c) => ok(e.id, c));
    if (!yid) continue;
    usedH.add(e.id);
    usedY.add(yid);
    pairs.push({ h: e.id, y: yid, kind: "exact", score: 1 });
  }

  // 3. Fuzzy: todos los candidatos ≥ el umbral de «dudoso», del mejor al
  //    peor; cada ejercicio entra una sola vez.
  const candidates: { h: string; y: string; score: number }[] = [];
  for (const he of h) {
    if (usedH.has(he.id)) continue;
    const hk = hKey.get(he.id)!;
    for (const ye of y) {
      if (!ok(he.id, ye.id)) continue;
      const yk = yKey.get(ye.id)!;
      // Cota rápida: con largos muy distintos no puede llegar al umbral.
      if (1 - Math.abs(hk.length - yk.length) / Math.max(hk.length, yk.length) < doubtfulFrom) continue;
      const score = nameScore(hk, yk);
      if (score >= doubtfulFrom) candidates.push({ h: he.id, y: ye.id, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score || (a.h < b.h ? -1 : a.h > b.h ? 1 : a.y < b.y ? -1 : 1));
  const doubtful: { h: string; y: string; score: number }[] = [];
  for (const c of candidates) {
    if (usedH.has(c.h) || usedY.has(c.y)) continue;
    if (c.score >= threshold) {
      usedH.add(c.h);
      usedY.add(c.y);
      pairs.push({ h: c.h, y: c.y, kind: "fuzzy", score: round3(c.score) });
    } else {
      doubtful.push({ ...c, score: round3(c.score) });
    }
  }
  // Un dudoso sólo se reporta si ninguno de los dos quedó emparejado después.
  const pending = doubtful.filter((d) => !usedH.has(d.h) && !usedY.has(d.y));
  return { pairs, doubtful: pending, usedH, usedY, warnings };
}

