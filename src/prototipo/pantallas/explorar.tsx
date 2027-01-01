"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Barcode,
  BookOpen,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  GitCompare,
  Keyboard,
  MapPin,
  Package,
  Plus,
  ScanLine,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { markNav } from "@/mobile/nav-direction";
import { triggerHaptic } from "@/lib/haptics";
import { Switch } from "@/mobile/ui/controls";
import { Bar, Tag } from "@/mobile/ui/display";
import { FoodThumb } from "@/mobile/ui/food-thumb";
import { Haptic } from "@/mobile/ui/haptic";
import { Sheet } from "@/mobile/ui/sheet";
import { gramos, kcal } from "@/mobile/screens/nutrition/format";
import {
  ALIMENTOS_BIBLIO,
  COMIDAS,
  DESPENSA,
  RECETAS,
  RECIENTES,
  RESTAURANTES,
  type EjemploAlimentoBiblio,
} from "../datos";
import { usePrototipo } from "../estado";
import { Bisel } from "../piezas";
import { P } from "../rutas";
import { Ir } from "../ui";

const BASE = `${P.nutricion}?vista=explorar`;
export const RUTAS_EXPLORAR = {
  base: BASE,
  h: (h: string) => `${BASE}&h=${h}`,
  alimento: (id: string, h = "biblioteca") => `${BASE}&h=${h}&alimento=${id}`,
  rest: (id: string) => `${BASE}&h=fuera&rest=${id}`,
  receta: (id: string) => `${BASE}&h=recetas&receta=${id}`,
};

const alimento = (id: string) => ALIMENTOS_BIBLIO.find((a) => a.id === id)!;

const MACROS = [
  { key: "p", label: "Proteína", color: "var(--m-protein)", kcalG: 4 },
  { key: "c", label: "Carbohidratos", color: "var(--m-carbs)", kcalG: 4 },
  { key: "gr", label: "Grasas", color: "var(--m-fat)", kcalG: 9 },
] as const;

export const HERRAMIENTAS = [
  {
    titulo: "Buscar y comparar",
    filas: [
      {
        id: "biblioteca",
        icon: BookOpen,
        label: "Biblioteca de alimentos",
        sub: "Con sus macros y fuentes",
      },
      {
        id: "comparar",
        icon: GitCompare,
        label: "Comparar",
        sub: "Dos alimentos lado a lado",
      },
      {
        id: "escanear",
        icon: Barcode,
        label: "Escanear código",
        sub: "El código del empaque",
      },
    ],
  },
  {
    titulo: "Cocinar y salir",
    filas: [
      {
        id: "fuera",
        icon: MapPin,
        label: "Comer fuera",
        sub: "Platos de restaurantes",
      },
      { id: "recetas", icon: ChefHat, label: "Recetas", sub: "Con sus macros" },
      {
        id: "despensa",
        icon: Package,
        label: "Despensa",
        sub: "Lo que tienes en casa",
      },
    ],
  },
];

function Volver({ href, glass }: { href: string; glass?: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Volver"
      className="m-icon-btn m-press"
      data-glass={glass ? "" : undefined}
      onClick={() => {
        markNav("back");
        router.push(href);
      }}
    >
      <ChevronLeft size={20} aria-hidden="true" />
    </button>
  );
}

/**
 * Cabeza de cada herramienta. Con el diseño Bento, la herramienta abre con su
 * misma tarjeta en grande (bisel con brillo, icono, lo que hay dentro), para
 * que se sienta la continuación del mosaico.
 */
function Cabeza({
  titulo,
  volver,
  icono,
  eyebrow,
  sub,
  dato: d,
  adorno,
}: {
  titulo: string;
  volver: string;
  icono?: ReactNode;
  eyebrow?: string;
  sub?: string;
  dato?: { n: string; u: string } | null;
  adorno?: ReactNode;
}) {
  const { disenos } = usePrototipo();
  if (disenos.explorar === "a" && icono)
    return (
      <header className="p-herr-cab">
        <Volver href={volver} />
        <Bisel glow className="p-herr-hero">
          <span className="m-row" style={{ justifyContent: "space-between" }}>
            <span className="p-tile-ico" aria-hidden="true">
              {icono}
            </span>
            {d && (
              <span className="p-estante-dato">
                {d.n}
                <small>{d.u}</small>
              </span>
            )}
          </span>
          <span className="m-stack" style={{ gap: 4 }}>
            {eyebrow && (
              <span className="m-eyebrow" data-tone="accent">
                {eyebrow}
              </span>
            )}
            <h1 className="p-herr-titulo">{titulo}</h1>
            {sub && <span className="m-sub">{sub}</span>}
          </span>
          {adorno}
        </Bisel>
      </header>
    );
  return (
    <header className="m-step-head">
      <Volver href={volver} />
      <h1 className="m-title" style={{ fontSize: 26 }}>
        {titulo}
      </h1>
    </header>
  );
}

function FilaAlimento({ a, h }: { a: EjemploAlimentoBiblio; h?: string }) {
  return (
    <Ir href={RUTAS_EXPLORAR.alimento(a.id, h)} className="m-list-row m-press">
      <FoodThumb foodGroup={a.grupo} size={44} />
      <span className="m-list-row-main">
        <span className="m-list-row-title">{a.nombre}</span>
        <span className="m-list-row-sub m-num">
          {kcal(a.kcal)} kcal · {gramos(a.p)} g proteína · por 100 g
        </span>
      </span>
      <ChevronRight className="m-chevron" size={18} aria-hidden="true" />
    </Ir>
  );
}

function Buscador({
  valor,
  onCambio,
  texto = "Buscar alimento",
}: {
  valor: string;
  onCambio: (v: string) => void;
  texto?: string;
}) {
  return (
    <label className="m-search">
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">{texto}</span>
      <input
        type="search"
        placeholder={texto}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
      />
    </label>
  );
}

const coincide = (a: EjemploAlimentoBiblio, q: string) =>
  `${a.nombre} ${a.categoria}`.toLowerCase().includes(q.trim().toLowerCase());

/** Explorar: la búsqueda primero, los recientes y las herramientas. */
export function ExplorarInicio() {
  const [q, setQ] = useState("");
  const resultados = q.trim()
    ? ALIMENTOS_BIBLIO.filter((a) => coincide(a, q))
    : [];
  return (
    <div className="m-body m-stagger">
      <Buscador
        valor={q}
        onCambio={setQ}
        texto="Buscar alimento, receta o restaurante"
      />
      {q.trim() ? (
        <section className="m-stack" aria-label="Resultados">
          {resultados.length ? (
            resultados.map((a) => <FilaAlimento key={a.id} a={a} />)
          ) : (
            <p className="m-sub">
              No hay alimentos con «{q.trim()}». Prueba con otra palabra o
              escanea el código del empaque.
            </p>
          )}
        </section>
      ) : (
        <section className="m-stack" style={{ gap: 8 }}>
          <h2 className="m-eyebrow">Recientes</h2>
          <div className="m-chips-scroll">
            {RECIENTES.map((id) => (
              <Ir
                key={id}
                href={RUTAS_EXPLORAR.alimento(id)}
                className="m-chip-toggle m-press p-chip-ico"
                style={{ height: 44 }}
              >
                <Clock size={14} aria-hidden="true" />
                {alimento(id).nombre}
              </Ir>
            ))}
          </div>
        </section>
      )}
      <Herramientas />
    </div>
  );
}

const TODAS = HERRAMIENTAS.flatMap((g) => g.filas);
const herr = (id: string) => TODAS.find((f) => f.id === id)!;

/** Lo que hay dentro de cada herramienta, para el estante. */
function dato(id: string, hay: number): { n: string; u: string } | null {
  switch (id) {
    case "biblioteca":
      return { n: String(ALIMENTOS_BIBLIO.length), u: "alimentos" };
    case "comparar":
    case "escanear":
      return null;
    case "fuera":
      return { n: String(RESTAURANTES.length), u: "restaurantes" };
    case "recetas":
      return { n: String(RECETAS.length), u: "recetas" };
    default:
      return { n: `${hay}/${DESPENSA.length}`, u: "en casa" };
  }
}

/** Las herramientas según el diseño elegido en el panel de prueba. */
function Herramientas() {
  const { disenos } = usePrototipo();
  const hay = DESPENSA.filter((d) => d.hay).length;

  if (disenos.explorar === "a") {
    const Bib = herr("biblioteca");
    const chicas = ["fuera", "recetas", "despensa"].map(herr);
    return (
      <section
        className="m-stack"
        aria-label="Herramientas"
        style={{ gap: 10 }}
      >
        <div className="p-bento m-stagger">
          <Ir
            href={RUTAS_EXPLORAR.h("biblioteca")}
            className="p-bento-tile m-press"
            data-alto=""
          >
            <span className="p-tile-ico" aria-hidden="true">
              <Bib.icon size={20} />
            </span>
            <span className="m-stack" style={{ gap: 8 }}>
              <span className="p-bento-thumbs" aria-hidden="true">
                {ALIMENTOS_BIBLIO.slice(0, 4).map((x) => (
                  <FoodThumb key={x.id} foodGroup={x.grupo} size={30} />
                ))}
              </span>
              <span className="p-tile-label">{Bib.label}</span>
              <span className="p-tile-sub">{Bib.sub}</span>
            </span>
          </Ir>
          {["escanear", "comparar"]
            .map(herr)
            .map(({ id, icon: Icon, label, sub }) => (
              <Ir
                key={id}
                href={RUTAS_EXPLORAR.h(id)}
                className="p-bento-tile m-press"
              >
                <span className="p-tile-ico" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="m-stack" style={{ gap: 2 }}>
                  <span className="p-tile-label">{label}</span>
                  <span className="p-tile-sub">{sub}</span>
                </span>
              </Ir>
            ))}
        </div>
        <div className="p-bento-fila">
          {chicas.map(({ id, icon: Icon, label }) => (
            <Ir
              key={id}
              href={RUTAS_EXPLORAR.h(id)}
              className="p-bento-tile m-press"
            >
              <Icon
                size={20}
                aria-hidden="true"
                style={{ color: "var(--m-accent-line)" }}
              />
              <span className="p-tile-label" style={{ fontSize: 13 }}>
                {label}
              </span>
            </Ir>
          ))}
        </div>
      </section>
    );
  }

  if (disenos.explorar === "b")
    return (
      <>
        {HERRAMIENTAS.map((g) => (
          <section key={g.titulo} className="m-stack" style={{ gap: 8 }}>
            <h2 className="m-eyebrow">{g.titulo}</h2>
            <div className="p-estante">
              {g.filas.map(({ id, icon: Icon, label, sub }) => {
                const d = dato(id, hay);
                return (
                  <Ir
                    key={id}
                    href={RUTAS_EXPLORAR.h(id)}
                    className="p-bezel p-estante-card m-press"
                  >
                    <span className="p-bezel-core">
                      <span
                        className="m-row"
                        style={{ justifyContent: "space-between" }}
                      >
                        <span className="p-tile-ico" aria-hidden="true">
                          <Icon size={20} />
                        </span>
                        <span className="p-isla-end" aria-hidden="true">
                          <ChevronRight size={18} />
                        </span>
                      </span>
                      <span className="m-stack" style={{ gap: 2 }}>
                        {d && (
                          <span className="p-estante-dato">
                            {d.n}
                            <small>{d.u}</small>
                          </span>
                        )}
                        <span className="p-tile-label">{label}</span>
                        <span className="p-tile-sub">{sub}</span>
                      </span>
                    </span>
                  </Ir>
                );
              })}
            </div>
          </section>
        ))}
      </>
    );

  return (
    <>
      {HERRAMIENTAS.map((g) => (
        <section key={g.titulo} className="m-pref-group">
          <h2 className="m-eyebrow m-pref-title">{g.titulo}</h2>
          <div className="m-pref-card">
            {g.filas.map(({ id, icon: Icon, label, sub }) => (
              <Ir
                key={id}
                href={RUTAS_EXPLORAR.h(id)}
                className="m-pref-row m-press"
                style={{ width: "100%", textAlign: "left" }}
              >
                <Icon size={18} aria-hidden="true" style={{ flex: "none" }} />
                <span className="m-pref-label" style={{ flex: 1 }}>
                  {label}
                  <small
                    className="m-list-row-sub"
                    style={{ display: "block" }}
                  >
                    {sub}
                  </small>
                </span>
                <ChevronRight
                  size={18}
                  className="m-chevron"
                  aria-hidden="true"
                />
              </Ir>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function Biblioteca() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const categorias = [...new Set(ALIMENTOS_BIBLIO.map((a) => a.categoria))];
  const lista = ALIMENTOS_BIBLIO.filter(
    (a) => (!cat || a.categoria === cat) && (!q.trim() || coincide(a, q)),
  );
  return (
    <div className="m-screen" data-m-fullscreen="">
      <Cabeza
        titulo="Biblioteca de alimentos"
        volver={BASE}
        icono={<BookOpen size={20} />}
        eyebrow="Buscar y comparar"
        sub="Por 100 g, de USDA FoodData Central"
        dato={dato("biblioteca", 0)}
        adorno={
          <span className="p-bento-thumbs" aria-hidden="true">
            {ALIMENTOS_BIBLIO.slice(0, 6).map((x) => (
              <FoodThumb key={x.id} foodGroup={x.grupo} size={30} />
            ))}
          </span>
        }
      />
      <div className="m-body">
        <Buscador valor={q} onCambio={setQ} />
        <div className="m-chips-scroll" role="group" aria-label="Categoría">
          <button
            type="button"
            className="m-filter m-press"
            aria-current={!cat ? "page" : undefined}
            onClick={() => setCat(null)}
          >
            Todos
          </button>
          {categorias.map((c) => (
            <button
              key={c}
              type="button"
              className="m-filter m-press"
              aria-current={cat === c ? "page" : undefined}
              onClick={() => setCat(cat === c ? null : c)}
            >
              {c}
            </button>
          ))}
        </div>
        <p className="m-sub">
          {lista.length} alimentos · valores por 100 g, de USDA FoodData Central
        </p>
        <div className="m-stack m-stagger">
          {lista.map((a) => (
            <FilaAlimento key={a.id} a={a} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Los macros de una cantidad: la leyenda de la ficha de alimento de la app. */
function Leyenda({
  a,
  g,
}: {
  a: { kcal: number; p: number; c: number; gr: number };
  g: number;
}) {
  const f = g / 100;
  const total = MACROS.reduce((t, m) => t + a[m.key] * f * m.kcalG, 0);
  return (
    <ul className="m-macro-legend">
      {MACROS.map((m) => {
        const gr = a[m.key] * f;
        const k = gr * m.kcalG;
        return (
          <li key={m.key}>
            <span className="m-macro-legend-head">
              <span className="m-dot" style={{ background: m.color }} />
              <span className="m-macro-legend-name">{m.label}</span>
              <span className="m-num m-macro-legend-g">
                {gramos(gr)} g
                {total > 0 && (
                  <small> · {Math.round((k / total) * 100)}%</small>
                )}
              </span>
            </span>
            <Bar value={total > 0 ? k / total : 0} color={m.color} />
          </li>
        );
      })}
    </ul>
  );
}

function AgregarAHoy({
  open,
  onOpenChange,
  nombre,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  nombre: string;
}) {
  const p = usePrototipo();
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="¿En qué comida?"
      description="Se agrega solo por hoy; tu plan no cambia."
    >
      <div className="m-stack" style={{ gap: 8 }}>
        {COMIDAS.map((c) => (
          <button
            key={c.id}
            type="button"
            className="m-option-card m-press"
            style={{ minHeight: 56 }}
            onClick={() => {
              triggerHaptic("success");
              p.registrar();
              onOpenChange(false);
              toast(`${nombre}: agregado a ${c.tipo.toLowerCase()}`, {
                action: { label: "Deshacer", onClick: () => {} },
              });
            }}
          >
            <span className="m-list-row-main">
              <span className="m-list-row-title">
                <span className="m-num">{c.hora}</span> · {c.tipo}
              </span>
              <span className="m-list-row-sub">{c.nombre}</span>
            </span>
            <Plus size={18} aria-hidden="true" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function FichaAlimento({ id, volver }: { id: string; volver: string }) {
  const bento = usePrototipo().disenos.explorar === "a";
  const a = ALIMENTOS_BIBLIO.find((x) => x.id === id);
  const [g, setG] = useState(100);
  const [agregar, setAgregar] = useState(false);
  if (!a) return null;
  return (
    <div className="m-screen" data-m-fullscreen="">
      <Cabeza
        titulo={a.nombre}
        volver={volver}
        icono={<FoodThumb foodGroup={a.grupo} size={40} />}
        eyebrow={a.categoria}
        sub="Fuente: USDA FoodData Central"
      />
      <div className="m-body m-stagger">
        {!bento && (
          <div className="m-row" style={{ gap: 8, flexWrap: "wrap" }}>
            <Tag>{a.categoria}</Tag>
            <span className="m-sub">Fuente: USDA FoodData Central</span>
          </div>
        )}
        <div className="m-chips" role="group" aria-label="Cantidad">
          {[
            { label: "100 g", g: 100 },
            { label: `${a.porcion.nombre} · ${a.porcion.g} g`, g: a.porcion.g },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              className="m-chip-toggle m-press"
              aria-pressed={g === o.g}
              style={{ height: 44 }}
              onClick={() => setG(o.g)}
            >
              {o.label}
            </button>
          ))}
        </div>
        <section className="m-card" aria-label="Macros">
          <div className="m-nutri-sum-big">
            <span className="m-num">{kcal((a.kcal * g) / 100)}</span>
            <small>kcal</small>
          </div>
          <Leyenda a={a} g={g} />
        </section>
        <Ir
          href={`${RUTAS_EXPLORAR.h("comparar")}&a=${a.id}`}
          className="m-btn m-press"
          data-block=""
        >
          <GitCompare size={16} aria-hidden="true" />
          Comparar con otro
        </Ir>
        <div className="m-active-spacer" />
      </div>
      <div className="m-step-foot">
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          onClick={() => setAgregar(true)}
        >
          <Haptic />
          <Plus size={16} aria-hidden="true" />
          Agregar a hoy
        </button>
      </div>
      <AgregarAHoy open={agregar} onOpenChange={setAgregar} nombre={a.nombre} />
    </div>
  );
}

function Comparar({ inicial }: { inicial: string | null }) {
  const [ids, setIds] = useState<[string, string]>([
    inicial ?? "a3",
    inicial === "a9" ? "a3" : "a9",
  ]);
  const [eligiendo, setEligiendo] = useState<0 | 1 | null>(null);
  const [A, B] = ids.map(alimento) as [
    EjemploAlimentoBiblio,
    EjemploAlimentoBiblio,
  ];
  const filas = [
    { label: "Energía", u: "kcal", a: A.kcal, b: B.kcal, mas: "menos" },
    { label: "Proteína", u: "g", a: A.p, b: B.p, mas: "más" },
    { label: "Carbohidratos", u: "g", a: A.c, b: B.c, mas: null },
    { label: "Grasas", u: "g", a: A.gr, b: B.gr, mas: null },
  ] as const;
  return (
    <div className="m-screen" data-m-fullscreen="">
      <Cabeza
        titulo="Comparar"
        volver={BASE}
        icono={<GitCompare size={20} />}
        eyebrow="Buscar y comparar"
        sub="Toca un alimento para cambiarlo"
      />
      <div className="m-body m-stagger">
        <div className="m-grid-2">
          {[A, B].map((x, i) => (
            <button
              key={i}
              type="button"
              className="m-card m-press p-cmp-pick"
              onClick={() => setEligiendo(i as 0 | 1)}
            >
              <FoodThumb foodGroup={x.grupo} size={44} />
              <span
                className="m-list-row-title"
                style={{ whiteSpace: "normal" }}
              >
                {x.nombre}
              </span>
              <span className="m-sub">Cambiar</span>
            </button>
          ))}
        </div>
        <div className="m-card m-nutri" data-size="sm">
          <div className="m-nutri-row" data-head="">
            <span>Por 100 g</span>
            <span>{A.nombre.split(" ")[0]}</span>
            <span>{B.nombre.split(" ")[0]}</span>
          </div>
          {filas.map((f) => {
            const gana =
              f.mas === "más"
                ? f.a > f.b
                  ? 0
                  : f.b > f.a
                    ? 1
                    : null
                : f.mas === "menos"
                  ? f.a < f.b
                    ? 0
                    : f.b < f.a
                      ? 1
                      : null
                  : null;
            return (
              <div key={f.label} className="m-nutri-row">
                <span>{f.label}</span>
                {[f.a, f.b].map((v, i) => (
                  <span
                    key={i}
                    className="m-num"
                    style={
                      gana === i
                        ? { color: "var(--m-accent)", fontWeight: 700 }
                        : undefined
                    }
                  >
                    {f.u === "kcal" ? kcal(v) : gramos(v)} {f.u}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
        <p className="m-sub">
          En naranja, el que tiene más proteína o menos energía. Valores de USDA
          FoodData Central.
        </p>
      </div>
      <Sheet
        open={eligiendo !== null}
        onOpenChange={(o) => !o && setEligiendo(null)}
        title="Elegir alimento"
      >
        <div
          className="m-stack"
          style={{ gap: 8, maxHeight: "60svh", overflowY: "auto" }}
        >
          {ALIMENTOS_BIBLIO.map((a) => (
            <button
              key={a.id}
              type="button"
              className="m-list-row m-press"
              aria-pressed={eligiendo !== null && ids[eligiendo] === a.id}
              onClick={() => {
                if (eligiendo === null) return;
                const n = [...ids] as [string, string];
                n[eligiendo] = a.id;
                setIds(n);
                setEligiendo(null);
              }}
            >
              <FoodThumb foodGroup={a.grupo} size={36} />
              <span className="m-list-row-main">
                <span className="m-list-row-title">{a.nombre}</span>
                <span className="m-list-row-sub m-num">
                  {kcal(a.kcal)} kcal · por 100 g
                </span>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

function Escanear() {
  const router = useRouter();
  const [manual, setManual] = useState(false);
  return (
    <div className="m-scan" data-m-fullscreen="">
      <div className="m-scan-top">
        <button
          type="button"
          className="m-icon-btn m-press"
          data-glass=""
          aria-label="Cerrar escáner"
          onClick={() => {
            markNav("back");
            router.push(BASE);
          }}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="m-scan-frame" aria-hidden="true">
        <span className="m-scan-line" />
      </div>
      <p className="m-scan-help" role="status">
        Apunta al código de barras del empaque
      </p>
      <div className="m-scan-foot" style={{ display: "grid", gap: 10 }}>
        <Ir
          href={RUTAS_EXPLORAR.alimento("a7", "escanear")}
          className="m-btn m-press"
          data-block=""
        >
          <ScanLine size={16} aria-hidden="true" />
          Simular lectura
        </Ir>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => setManual(true)}
        >
          <Keyboard size={16} aria-hidden="true" />
          Escribir código
        </button>
      </div>
      <Sheet
        open={manual}
        onOpenChange={setManual}
        title="Escribir código"
        description="Los números bajo las barras del envase."
      >
        <form
          className="m-stack"
          onSubmit={(e) => {
            e.preventDefault();
            markNav("forward");
            router.push(RUTAS_EXPLORAR.alimento("a7", "escanear"));
          }}
        >
          <input
            className="m-input"
            inputMode="numeric"
            placeholder="7 441 000 000 000"
            aria-label="Código de barras"
          />
          <button
            type="submit"
            className="m-btn m-press"
            data-variant="primary"
            data-block=""
          >
            Buscar
          </button>
        </form>
      </Sheet>
    </div>
  );
}

function ComerFuera({ rest }: { rest: string | null }) {
  const bento = usePrototipo().disenos.explorar === "a";
  const [q, setQ] = useState("");
  const r = RESTAURANTES.find((x) => x.id === rest);
  if (r)
    return (
      <div className="m-screen" data-m-fullscreen="">
        <Cabeza
          titulo={r.nombre}
          volver={RUTAS_EXPLORAR.h("fuera")}
          icono={<span className="p-herr-letra">{r.nombre.charAt(0)}</span>}
          eyebrow={r.tipo}
          sub="Estimados por plato; tócalo para agregarlo a hoy"
          dato={{ n: String(r.platos.length), u: "platos" }}
        />
        <div className="m-body m-stagger">
          {!bento && (
            <p className="m-sub">
              {r.tipo} · estimados por plato; tócalo para agregarlo a hoy
            </p>
          )}
          {r.platos.map((d) => (
            <PlatoFuera key={d.nombre} plato={d} />
          ))}
        </div>
      </div>
    );
  const lista = RESTAURANTES.filter((x) =>
    `${x.nombre} ${x.tipo}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <div className="m-screen" data-m-fullscreen="">
      <Cabeza
        titulo="Comer fuera"
        volver={BASE}
        icono={<MapPin size={20} />}
        eyebrow="Cocinar y salir"
        sub="Platos de restaurantes, con su estimado"
        dato={dato("fuera", 0)}
      />
      <div className="m-body m-stagger">
        <Buscador valor={q} onCambio={setQ} texto="Buscar restaurante" />
        {lista.map((x) => (
          <Ir
            key={x.id}
            href={RUTAS_EXPLORAR.rest(x.id)}
            className="m-list-row m-press"
          >
            <span className="m-rest-avatar" aria-hidden="true">
              {x.nombre.charAt(0)}
            </span>
            <span className="m-list-row-main">
              <span className="m-list-row-title">{x.nombre}</span>
              <span className="m-list-row-sub">
                {x.tipo} · {x.platos.length} platos
              </span>
            </span>
            <ChevronRight className="m-chevron" size={18} aria-hidden="true" />
          </Ir>
        ))}
      </div>
    </div>
  );
}

function PlatoFuera({
  plato,
}: {
  plato: { nombre: string; kcal: number; p: number; nota: string };
}) {
  const [agregar, setAgregar] = useState(false);
  return (
    <>
      <button
        type="button"
        className="m-list-row m-press"
        onClick={() => setAgregar(true)}
      >
        <span className="m-list-row-main">
          <span className="m-list-row-title">{plato.nombre}</span>
          <span className="m-list-row-sub m-num">
            ~{kcal(plato.kcal)} kcal · {plato.p} g proteína
          </span>
          <span className="m-list-row-sub">{plato.nota}</span>
        </span>
        <Plus size={18} aria-hidden="true" />
      </button>
      <AgregarAHoy
        open={agregar}
        onOpenChange={setAgregar}
        nombre={plato.nombre}
      />
    </>
  );
}

function macrosDe(ings: { id: string; g: number }[]) {
  return ings.reduce(
    (t, i) => {
      const a = alimento(i.id);
      const f = i.g / 100;
      return {
        kcal: t.kcal + a.kcal * f,
        p: t.p + a.p * f,
        c: t.c + a.c * f,
        gr: t.gr + a.gr * f,
      };
    },
    { kcal: 0, p: 0, c: 0, gr: 0 },
  );
}

function Recetas({ receta }: { receta: string | null }) {
  const bento = usePrototipo().disenos.explorar === "a";
  const [agregar, setAgregar] = useState(false);
  const r = RECETAS.find((x) => x.id === receta);
  if (r) {
    const t = macrosDe(r.ingredientes);
    const porcion = {
      kcal: t.kcal / r.porciones,
      p: t.p / r.porciones,
      c: t.c / r.porciones,
      gr: t.gr / r.porciones,
    };
    return (
      <div className="m-screen" data-m-fullscreen="">
        <Cabeza
          titulo={r.nombre}
          volver={RUTAS_EXPLORAR.h("recetas")}
          icono={<ChefHat size={20} />}
          eyebrow={`${r.porciones} ${r.porciones === 1 ? "porción" : "porciones"} · ${r.minutos} min`}
          dato={{ n: kcal(porcion.kcal), u: "kcal por porción" }}
        />
        <div className="m-body m-stagger">
          {!bento && (
            <p className="m-sub m-num">
              {r.porciones} {r.porciones === 1 ? "porción" : "porciones"} ·{" "}
              {r.minutos} min
            </p>
          )}
          <section className="m-card" aria-label="Por porción">
            <span className="m-eyebrow">Por porción</span>
            <div className="m-nutri-sum-big">
              <span className="m-num">{kcal(porcion.kcal)}</span>
              <small>kcal</small>
            </div>
            <Leyenda a={porcion} g={100} />
          </section>
          <section className="m-stack" aria-labelledby="p-rec-ing">
            <h2 id="p-rec-ing" className="m-section">
              Ingredientes
            </h2>
            {r.ingredientes.map((i) => {
              const a = alimento(i.id);
              return (
                <Ir
                  key={i.id}
                  href={RUTAS_EXPLORAR.alimento(i.id, "recetas")}
                  className="m-list-row m-press"
                >
                  <FoodThumb foodGroup={a.grupo} size={40} />
                  <span className="m-list-row-main">
                    <span className="m-list-row-title">{a.nombre}</span>
                    <span className="m-list-row-sub m-num">
                      {i.g} g · {kcal((a.kcal * i.g) / 100)} kcal
                    </span>
                  </span>
                  <ChevronRight
                    className="m-chevron"
                    size={18}
                    aria-hidden="true"
                  />
                </Ir>
              );
            })}
          </section>
          <div className="m-active-spacer" />
        </div>
        <div className="m-step-foot">
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            onClick={() => setAgregar(true)}
          >
            <Haptic />
            <Plus size={16} aria-hidden="true" />
            Agregar una porción a hoy
          </button>
        </div>
        <AgregarAHoy
          open={agregar}
          onOpenChange={setAgregar}
          nombre={r.nombre}
        />
      </div>
    );
  }
  return (
    <div className="m-screen" data-m-fullscreen="">
      <Cabeza
        titulo="Recetas"
        volver={BASE}
        icono={<ChefHat size={20} />}
        eyebrow="Cocinar y salir"
        sub="Con sus macros por porción"
        dato={dato("recetas", 0)}
      />
      <div className="m-body m-stagger">
        {RECETAS.map((x) => {
          const t = macrosDe(x.ingredientes);
          return (
            <Ir
              key={x.id}
              href={RUTAS_EXPLORAR.receta(x.id)}
              className="m-list-row m-press"
            >
              <span className="m-list-row-lead" aria-hidden="true">
                <ChefHat size={18} />
              </span>
              <span className="m-list-row-main">
                <span className="m-list-row-title">{x.nombre}</span>
                <span className="m-list-row-sub m-num">
                  {kcal(t.kcal / x.porciones)} kcal por porción · {x.minutos}{" "}
                  min
                </span>
              </span>
              <ChevronRight
                className="m-chevron"
                size={18}
                aria-hidden="true"
              />
            </Ir>
          );
        })}
      </div>
    </div>
  );
}

function Despensa() {
  const p = usePrototipo();
  const [hay, setHay] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(DESPENSA.map((d) => [d.id, d.hay])),
  );
  const cuantos = Object.values(hay).filter(Boolean).length;
  return (
    <div className="m-screen" data-m-fullscreen="">
      <Cabeza
        titulo="Despensa"
        volver={BASE}
        icono={<Package size={20} />}
        eyebrow="Cocinar y salir"
        sub="Marca lo que se acabó"
        dato={{ n: `${cuantos}/${DESPENSA.length}`, u: "en casa" }}
      />
      <div className="m-body m-stagger">
        {p.disenos.explorar !== "a" && (
          <p className="m-sub">
            {cuantos} de {DESPENSA.length} en casa. Marca lo que se acabó.
          </p>
        )}
        <div className="m-pref-card">
          {DESPENSA.map((d) => {
            const a = alimento(d.id);
            return (
              <div key={d.id} className="m-pref-row">
                <FoodThumb foodGroup={a.grupo} size={36} />
                <span className="m-pref-label" style={{ flex: 1 }}>
                  {a.nombre}
                  <small
                    className="m-list-row-sub"
                    style={{ display: "block" }}
                  >
                    {hay[d.id] ? "En casa" : "Se acabó"}
                  </small>
                </span>
                <Switch
                  label={`${a.nombre} en casa`}
                  checked={hay[d.id] ?? false}
                  onCheckedChange={(v) => setHay((h) => ({ ...h, [d.id]: v }))}
                />
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          style={{ height: 48 }}
          onClick={() => p.abrir({ tipo: "preguntar", seccion: "nutricion" })}
        >
          <Sparkles size={16} aria-hidden="true" />
          ¿Qué cocino con lo que tengo?
        </button>
      </div>
    </div>
  );
}

/** Las herramientas de Explorar, cada una en su pantalla. */
export function HerramientaExplorar({ params }: { params: URLSearchParams }) {
  const h = params.get("h");
  const al = params.get("alimento");
  if (al) {
    const volver =
      h && h !== "biblioteca"
        ? RUTAS_EXPLORAR.h(h)
        : RUTAS_EXPLORAR.h("biblioteca");
    return <FichaAlimento id={al} volver={h === "escanear" ? BASE : volver} />;
  }
  switch (h) {
    case "biblioteca":
      return <Biblioteca />;
    case "comparar":
      return <Comparar inicial={params.get("a")} />;
    case "escanear":
      return <Escanear />;
    case "fuera":
      return <ComerFuera rest={params.get("rest")} />;
    case "recetas":
      return <Recetas receta={params.get("receta")} />;
    case "despensa":
      return <Despensa />;
    default:
      return null;
  }
}
