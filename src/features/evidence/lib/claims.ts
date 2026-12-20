/**
 * Las afirmaciones de la Base científica AMS y su fuente, parte por parte
 * (dic 2026, tras la cita de King 2022 que respaldaba texto de otros dos
 * estudios).
 *
 * Una fila o un párrafo que cita varios estudios no se le atribuye entero a
 * cada uno: cada parte va con el estudio que la cita en línea («… (King
 * 2022)»). Si una fila no cita en línea, todo su texto es de todas sus
 * fuentes, y la prueba exige que cada parte sea del tema de cada una.
 *
 * Puro. Lo usan el generador de la biblioteca (scripts/evidencia-ams.mjs),
 * el copiloto (qué parte del método respalda cada estudio que cita) y la
 * prueba de la biblioteca (claims.test.ts).
 */

/** Una referencia de la sección 12. */
export type ClaimRef = {
  /** La entrada tal cual («King A y cols. (2022). …»). */
  cita: string;
  grupo: string;
  autores: string | null;
  anio: number | null;
  titulo: string;
  revista: string | null;
  /** La menciona el creador original («(C)» en el documento). */
  creador: boolean;
};

/** Un pasaje citable de las secciones 1–11. */
export type ClaimUnit = {
  h2: string;
  h3: string;
  tipo: "texto" | "tabla" | "regla";
  texto: string;
  /** Filas de la sección 11. */
  regla?: string;
  veredicto?: string;
  aplicar?: string;
  fuente?: string;
};

/** Una parte de un pasaje y los estudios que la respaldan. */
export type Claim = {
  unit: ClaimUnit;
  /** El texto que respalda este estudio (la parte, no la fila entera). */
  texto: string;
};

/** Marca de una parte que es regla del método, no de un estudio. */
export const METHOD_TAG = "(regla del método)";

/**
 * Marca de una parte sin estudio en la biblioteca (en minúsculas y sin
 * tildes). Se muestra tal cual: es honesto y la auditoría la lista aparte.
 */
export const UNSOURCED_TAG = "sin fuente verificada";

export const sinTilde = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const plano = (s: string) => sinTilde(s).toLowerCase();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ───────────────────────── Referencias (§12) ───────────────────────── */

/**
 * Las referencias de la sección 12, una por una. El PDF original pegó
 * algunas entradas en el mismo párrafo («… (C) Garthe…»): se separan por la
 * marca (C).
 */
export function parseReferences(md: string): ClaimRef[] {
  const sec = md.slice(md.indexOf("## 12. Referencias"));
  const out: { grupo: string; texto: string }[] = [];
  let grupo: string | null = null;
  for (const linea of sec.split("\n")) {
    const g = linea.match(/^### (.+)/);
    if (g) grupo = g[1]!.trim();
    if (!linea.startsWith("- ") || !grupo) continue;
    const partes = linea
      .slice(2)
      .split(/(?<=\(C\))\s+(?=\S)/u)
      .map((s) => s.trim())
      .filter(Boolean);
    out.push(...partes.map((texto) => ({ grupo: grupo!, texto })));
  }
  // «Nutrients. (C)» es el resto de la entrada anterior partida por el PDF.
  for (let i = out.length - 1; i > 0; i--) {
    if (
      !/\(\d{4}\)/.test(out[i]!.texto) &&
      !/^(NIH|USDA|EFSA|Ensayo)/.test(out[i]!.texto)
    ) {
      out[i - 1]!.texto += " " + out[i]!.texto;
      out.splice(i, 1);
    }
  }
  return out.map((r) => {
    const creador = /\(C\)\s*$/.test(r.texto);
    const texto = r.texto.replace(/\s*\(C\)\s*$/, "").trim();
    const m = texto.match(/^(.+?)\s*\((\d{4})\)\.\s*(.+)$/);
    let autores: string | null = null;
    let anio: string | null = null;
    let resto = texto;
    if (m)
      [, autores, anio, resto] = m as unknown as [
        string,
        string,
        string,
        string,
      ];
    const t = resto.match(/^(.+?[.?])\s+([^.?]+?)\.?\s*$/);
    return {
      grupo: r.grupo,
      cita: texto,
      creador,
      autores,
      anio: anio ? Number(anio) : null,
      titulo: t ? t[1]!.replace(/\.$/, "") : resto.replace(/\.$/, ""),
      revista: t ? t[2]! : null,
    };
  });
}

/* ───────────────────── Pasajes citables (§1–§11) ───────────────────── */

export function parseUnits(md: string): ClaimUnit[] {
  const unidades: ClaimUnit[] = [];
  let h2 = "";
  let h3 = "";
  const fin = md.indexOf("## 12. Referencias");
  for (const linea of md.slice(0, fin < 0 ? undefined : fin).split("\n")) {
    const a = linea.match(/^## (.+)/);
    const b = linea.match(/^### (.+)/);
    if (a) {
      h2 = a[1]!.trim();
      h3 = "";
      continue;
    }
    // §0 (cómo usar el documento) nombra a las sociedades en general.
    if (h2.startsWith("0.")) continue;
    if (b) {
      h3 = b[1]!.trim();
      continue;
    }
    const t = linea.trim();
    if (
      !t ||
      /^\|\s*-/.test(t) ||
      /^\| (Regla del creador|Nivel|Situación)/.test(t)
    )
      continue;
    if (t.startsWith("|")) {
      const c = t
        .split("|")
        .slice(1, -1)
        .map((s) => s.trim());
      if (h2.startsWith("11") && c.length === 4)
        unidades.push({
          h2,
          h3,
          tipo: "regla",
          regla: c[0],
          veredicto: c[1],
          aplicar: c[2],
          fuente: c[3],
          texto: c.join(" "),
        });
      else unidades.push({ h2, h3, tipo: "tabla", texto: c.join(" · ") });
      continue;
    }
    unidades.push({ h2, h3, tipo: "texto", texto: t.replace(/^- /, "") });
  }
  return unidades;
}

/* ──────────────────── Cómo se nombra cada estudio ──────────────────── */

/** Referencias que el texto nombra por organización o por descripción. */
const ALIAS: [RegExp, RegExp][] = [
  [/^ACSM/, /ACSM[^.|]{0,30}2026|ACSM \(2026\)/],
  [/^Bull FC/, /OMS,? 2020|\bBull\b/],
  [/^Watson NF/, /AASM|\bWatson\b/],
  [/^USDA/, /EE\. ?UU\. 2025–2030|2025–2030/],
  // «NIH ODS» es la ficha del magnesio; «un ensayo del NIH» es Hall 2019.
  [/^NIH/, /\bNIH ODS\b/],
  [/^EFSA/, /\bEFSA\b/],
  [/^Ensayo de restricción/, /Coastal Carolina|NCT06079658/],
  [/^Maughan/, /\bIOC\b|\bCOI\b|\bMaughan\b/],
  [/^Demay/, /Endocrine Society|\bDemay\b/],
  [/^Meeusen/, /\bMeeusen\b|\bECSS\b/],
  [/^Sawka/, /\bSawka\b/],
  [/^Monteyne/, /otro ensayo en 2023 con ~2 g\/kg|Monteyne/],
];

/** Mismo apellido y año en varias referencias: la palabra del tema decide. */
const DESEMPATE: [RegExp, RegExp][] = [
  [/^Schoenfeld BJ y cols\. \(2017\)\. Weekly/, /volumen|semanal/i],
  [/^Schoenfeld BJ y cols\. \(2017\)\. Low/, /carga|liger|pesad|reps/i],
  [
    /^Schoenfeld BJ y cols\. \(2016\)\. Training frequency/,
    /frecuencia|veces/i,
  ],
  [/^Schoenfeld BJ y cols\. \(2016\)\. Rest/, /descanso|minutos|\bmin\b/i],
  [/^Schoenfeld BJ y cols\. \(2018\)\. Mind/, /mente|conexión|enfoc/i],
  [/^Schoenfeld BJ y cols\. \(2015\)/, /comida|comer/i],
  // Dos Helms 2014: la guía para culturistas y la revisión en atletas delgados.
  [/^Helms ER y cols\. \(2014\)/, /culturista|por semana/i],
  [/^Helms ER, Zinn C/, /atletas delgados/i],
];

/**
 * ¿El año que acompaña al apellido en la posición `i` es `anio`? Cuenta el
 * año (o la lista de años) DESPUÉS del apellido, hasta el siguiente «;» (en
 * «Schoenfeld 2014; Moro 2016», el de Schoenfeld es 2014, no 2016); si no hay
 * ninguno después, el más cercano antes.
 */
export function yearOf(
  p: string,
  i: number,
  largo: number,
  anio: number,
  span = 40,
): boolean {
  // Después: los años hasta el siguiente «;» («Refalo 2023, 2024»).
  const despues = p.slice(i + largo, i + largo + span).split(";")[0] ?? "";
  const tras = despues.match(/\b(?:19|20)\d{2}\b/g);
  if (tras) return tras.includes(String(anio));
  const antes = p.slice(Math.max(0, i - span), i).match(/\b(?:19|20)\d{2}\b/g);
  return antes?.at(-1) === String(anio);
}

function apellidoDe(ref: ClaimRef): string | null {
  if (!ref.autores) return null;
  const m = ref.autores.replace(/^de /, "").match(/^[\p{L}'-]+/u);
  return m ? plano(m[0]) : null;
}

/**
 * ¿Este texto cita esta referencia? Apellido como palabra entera (Bell no es
 * Campbell) y su año a menos de 40 caracteres (ver `yearOf`).
 */
export function cites(
  ref: ClaimRef,
  texto: string,
  /** Dónde buscar el tema que desempata (por defecto, el mismo texto). */
  contexto: string = texto,
): boolean {
  const alias = ALIAS.find(([k]) => k.test(ref.cita));
  if (alias) return alias[1].test(texto);
  const ap = apellidoDe(ref);
  if (!ap || !ref.anio) return false;
  const p = plano(texto);
  const re = new RegExp(`(?<![a-z])${escape(ap)}(?![a-z])`, "g");
  let hit = false;
  for (const m of p.matchAll(re)) {
    if (yearOf(p, m.index!, ap.length, ref.anio)) {
      hit = true;
      break;
    }
  }
  if (!hit) return false;
  // Schoenfeld y Aragon 2018 no es «Schoenfeld 2018» de mente-músculo.
  if (/^Schoenfeld BJ y cols\. \(2018\)/.test(ref.cita) && /Aragon/.test(texto))
    return false;
  if (/^Schoenfeld BJ, Aragon/.test(ref.cita)) return /Aragon/.test(texto);
  const d = DESEMPATE.find(([k]) => k.test(ref.cita));
  return d ? d[1].test(contexto) : true;
}

/* ─────────────────────────── Partes ─────────────────────────── */

/** Frases de un párrafo («y cols.» y «et al.» no cierran la frase). */
export function sentences(texto: string): string[] {
  return texto
    .split(
      /(?<=[.!?])(?<!\bcols\.)(?<!\bal\.)(?<!\bEE\.)\s+(?=[A-ZÁÉÍÓÚÑ¿"«(*])/u,
    )
    .map((s) => s.trim())
    .filter((s) => s && !/^\*\*Nivel [ABCX]\.?\*\*$/.test(s));
}

/** Parte por «;» fuera de paréntesis («(Morton 2018; Nunes 2022)» no). */
function splitTop(texto: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === ";" && depth === 0) {
      out.push(texto.slice(from, i));
      from = i + 1;
    }
  }
  out.push(texto.slice(from));
  return out;
}

/** Partes de «Qué aplicar»: por punto y coma y por frase. */
export function clauses(texto: string): string[] {
  return splitTop(texto)
    .flatMap((c) => sentences(c.trim()))
    .map((s) => s.trim())
    .filter(Boolean);
}

/** ¿La fila de la §11 cita en línea, parte por parte? */
export function citesInline(u: ClaimUnit, refs: ClaimRef[]): boolean {
  return Boolean(
    u.aplicar &&
    (u.aplicar.includes(METHOD_TAG) ||
      refs.some(
        (r) => cites(r, u.fuente ?? "", u.texto) && cites(r, u.aplicar!),
      )),
  );
}

/** Las referencias que cita un pasaje (en la §11, su columna «Fuente»). */
export function refsOf(u: ClaimUnit, refs: ClaimRef[]): ClaimRef[] {
  const donde = u.tipo === "regla" ? (u.fuente ?? "") : u.texto;
  return refs.filter((r) => {
    if (cites(r, donde, u.texto)) return true;
    // Con alias vale también el apartado («Mínimos de salud (OMS, 2020)»).
    const alias = ALIAS.find(([k]) => k.test(r.cita));
    return Boolean(alias && u.tipo !== "regla" && alias[1].test(u.h3));
  });
}

const sinNivel = (s: string) =>
  s.replace(/\s*\*\*Nivel [ABCX]\.?\*\*/g, "").trim();

/**
 * Lo que respalda `ref` en el pasaje `u`: la parte que la cita. `null` si
 * el pasaje no la cita.
 */
export function claimOf(
  ref: ClaimRef,
  u: ClaimUnit,
  refs: ClaimRef[],
): string | null {
  const citadas = refsOf(u, refs);
  if (!citadas.some((r) => r.cita === ref.cita)) return null;
  if (u.tipo === "regla") {
    const aplicar = u.aplicar ?? "";
    if (!citesInline(u, refs)) return aplicar;
    const partes = clauses(aplicar).filter((c) =>
      cites(ref, c, `${c} ${u.regla ?? ""}`),
    );
    return partes.length ? partes.join("; ") : null;
  }
  if (citadas.length === 1) return u.texto;
  // Varios estudios en un párrafo: cada uno, su frase. Si todos se citan
  // juntos («(Schoenfeld y cols., 2017; López y cols., 2021)»), el párrafo
  // entero es de todos.
  const todas = sentences(u.texto);
  const grupos = new Set(
    todas
      .map((s) =>
        citadas
          .filter((r) => cites(r, s))
          .map((r) => r.cita)
          .join("|"),
      )
      .filter(Boolean),
  );
  if (grupos.size === 1) return u.texto;
  const frases = todas.filter((s) => cites(ref, s));
  return frases.length ? sinNivel(frases.join(" ")) : null;
}

/** Todas las afirmaciones de una referencia, parte por parte. */
export function claimsOf(
  ref: ClaimRef,
  units: ClaimUnit[],
  refs: ClaimRef[],
): Claim[] {
  return units.flatMap((u) => {
    const texto = claimOf(ref, u, refs);
    return texto ? [{ unit: u, texto }] : [];
  });
}

/* ─────────────────────────── Auditoría ─────────────────────────── */

const VEREDICTO_CON_EVIDENCIA = /^(Respaldada|Con matiz|Se corrige)$/;

/** Citas que no son estudios de la §12 y no deben contar como tales. */
const NO_ES_CITA = /^(—|-|)$/;

/** Lo que el tema y la población de un estudio exigen a su afirmación. */
export type ClaimTopic = {
  /** Palabras del tema (texto en minúsculas y sin tildes). */
  tema: RegExp;
  /** Si el estudio es de una población particular, la parte debe decirlo. */
  poblacion?: RegExp;
};

export type ClaimAudit = {
  /** Una fuente nombrada que no está en la §12. */
  sinFuente: { donde: string; cita: string }[];
  /** Una fila con veredicto de evidencia y sin ninguna fuente. */
  filaSinFuente: { regla: string; veredicto: string }[];
  /** Una fila con varias fuentes que no dice qué parte es de cuál. */
  sinPartes: { regla: string; fuentes: string[] }[];
  /** En una fila citada parte por parte, una parte sin estudio ni marca. */
  parteSinFuente: { regla: string; texto: string }[];
  /** Un estudio nombrado en un pasaje sin ninguna parte que lo cite. */
  fuenteSinParte: { donde: string; cita: string }[];
  /** Una parte atribuida a un estudio de otro tema. */
  otroTema: { cita: string; texto: string }[];
  /** Una parte de un estudio de una población particular que no la dice. */
  otraPoblacion: { cita: string; texto: string }[];
  /** Un estudio con afirmaciones y sin tema revisado. */
  sinTema: string[];
  /** Partes marcadas «sin fuente verificada» (pendientes, no errores). */
  pendientes: { donde: string; texto: string }[];
};

const marcada = (s: string) =>
  s.includes(METHOD_TAG) || plano(s).includes(UNSOURCED_TAG);

/**
 * Revisa toda la biblioteca: cada fuente nombrada existe en la §12, cada
 * fila con varias fuentes dice qué parte es de cuál, cada parte atribuida es
 * del tema (y la población) de su estudio, y nada queda sin fuente salvo lo
 * marcado como regla del método o «sin fuente verificada».
 */
export function auditClaims(
  md: string,
  topics: Record<string, ClaimTopic>,
): ClaimAudit {
  const refs = parseReferences(md);
  const units = parseUnits(md);
  const audit: ClaimAudit = {
    sinFuente: [],
    filaSinFuente: [],
    sinPartes: [],
    parteSinFuente: [],
    fuenteSinParte: [],
    otroTema: [],
    otraPoblacion: [],
    sinTema: [],
    pendientes: [],
  };
  const topicOf = (r: ClaimRef) =>
    Object.entries(topics).find(([k]) => r.cita.startsWith(k))?.[1];

  for (const u of units) {
    const donde = u.regla ?? (u.h3 || u.h2);
    const citadas = refsOf(u, refs);
    for (const r of citadas)
      if (!claimOf(r, u, refs))
        audit.fuenteSinParte.push({ donde, cita: r.cita.slice(0, 60) });

    if (u.tipo === "regla") {
      const fuente = u.fuente ?? "";
      const nombradas = splitTop(fuente)
        .map((s) => s.trim())
        .filter((s) => !NO_ES_CITA.test(s));
      for (const n of nombradas) {
        if (plano(n).includes(UNSOURCED_TAG)) continue;
        if (!refs.some((r) => cites(r, n, u.texto)))
          audit.sinFuente.push({ donde, cita: n });
      }
      if (
        !nombradas.some((n) => !plano(n).includes(UNSOURCED_TAG)) &&
        !plano(fuente).includes(UNSOURCED_TAG) &&
        VEREDICTO_CON_EVIDENCIA.test(u.veredicto ?? "")
      )
        audit.filaSinFuente.push({
          regla: donde,
          veredicto: u.veredicto ?? "",
        });
      if (plano(fuente).includes(UNSOURCED_TAG))
        audit.pendientes.push({ donde, texto: `Fuente: ${fuente}` });
      const inline = citesInline(u, refs);
      if (citadas.length > 1 && !inline)
        audit.sinPartes.push({
          regla: donde,
          fuentes: citadas.map((r) => r.cita.slice(0, 40)),
        });
      for (const c of clauses(u.aplicar ?? "")) {
        if (plano(c).includes(UNSOURCED_TAG))
          audit.pendientes.push({ donde, texto: c });
        if (
          inline &&
          !marcada(c) &&
          !citadas.some((r) => cites(r, c, `${c} ${u.regla ?? ""}`))
        )
          audit.parteSinFuente.push({ regla: donde, texto: c });
      }
    } else {
      if (plano(u.texto).includes(UNSOURCED_TAG))
        audit.pendientes.push({ donde, texto: u.texto });
      // Citas entre paréntesis con autor y año en el texto.
      for (const m of u.texto.matchAll(
        /\(([^()]*?\b(?:19|20)\d{2}[^()]*)\)/g,
      )) {
        if (plano(m[1]!).includes(UNSOURCED_TAG)) continue;
        for (const pieza of m[1]!.split(/;\s*/)) {
          if (!/[A-ZÁÉÍÓÚ][a-záéíóúñ]+/.test(pieza)) continue;
          if (!/\b(?:19|20)\d{2}\b/.test(pieza)) continue;
          // «(ensayo DIETFITS, Gardner y cols., JAMA 2018)»: basta una.
          if (!refs.some((r) => cites(r, pieza) || cites(r, m[1]!)))
            audit.sinFuente.push({ donde, cita: pieza.trim() });
        }
      }
    }
  }

  for (const r of refs) {
    const claims = claimsOf(r, units, refs);
    if (!claims.length) continue;
    const t = topicOf(r);
    if (!t) {
      audit.sinTema.push(r.cita.slice(0, 60));
      continue;
    }
    for (const c of claims) {
      const inline = c.unit.tipo === "regla" && citesInline(c.unit, refs);
      // Sin citas en línea, cada parte tiene que ser del tema de su fuente.
      const partes =
        c.unit.tipo === "regla" && !inline ? clauses(c.texto) : [c.texto];
      for (const p of partes) {
        if (marcada(p)) continue;
        const contexto = plano(
          c.unit.tipo === "regla"
            ? `${c.unit.regla} ${p}`
            : `${c.unit.h2} ${c.unit.h3} ${p}`,
        );
        if (!t.tema.test(contexto))
          audit.otroTema.push({ cita: r.cita.slice(0, 60), texto: p });
        if (t.poblacion && !t.poblacion.test(plano(p)))
          audit.otraPoblacion.push({ cita: r.cita.slice(0, 60), texto: p });
      }
    }
  }
  return audit;
}
