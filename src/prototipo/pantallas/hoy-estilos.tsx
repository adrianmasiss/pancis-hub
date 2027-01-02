"use client";

/**
 * Paso 4: tres estilos de Hoy inspirados en cómo las apps de streaming
 * presentan «lo que sigue». Se toma la composición (portada, filas que se
 * deslizan, carátulas, mini barra, carrusel, mosaico de secciones); los
 * colores, la letra, el vidrio y las curvas son los de la app. Cada pieza es
 * una sola superficie: nada de tarjetas dentro de tarjetas.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Droplet,
  Dumbbell,
  Info,
  Play,
  Scale,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  Utensils,
} from "lucide-react";
import { Haptic } from "@/mobile/ui/haptic";
import { kcal, litros } from "@/mobile/screens/nutrition/format";
import {
  COMIDAS,
  EJERCICIOS,
  HOY,
  METAS,
  PESO,
  PESOS,
  RUTINA,
  RUTINAS,
  USUARIO,
  type EjemploComida,
} from "../datos";
import type { Estilo } from "../estado";
import { P } from "../rutas";
import { Ir } from "../ui";

/** Lo que Hoy ya calcula; cada estilo solo lo acomoda distinto. */
export type HoyCtx = {
  hechas: string[];
  siguiente: EjemploComida | null;
  restantes: number;
  fraccion: number;
  aguaMl: number;
  peso: number | null;
  yaComi: (id: string, nombre: string) => void;
  agua: () => void;
  abrirPeso: () => void;
  copiloto: () => void;
  abrirCambiar: () => void;
  /** La entrada a «Cambiar hoy» según el diseño elegido (la isla). */
  cambiar: ReactNode;
};

const FONDO = (n: number) => `/acceso/fondos/imagen-${n}.webp`;

/** Foto de ejemplo para cada comida (las de la biblioteca de la app). */
const FOTO: Record<string, string> = {
  c1: "/foods/huevo.webp",
  c2: "/foods/banano.webp",
  c3: "/foods/brocoli.webp",
  c4: "/foods/pan.webp",
  c5: "/foods/tortilla-maiz.webp",
};

/** El tono de cada comida sale de los colores de macros que ya usa la app. */
const TONO: Record<string, string> = {
  mixto: "var(--m-accent)",
  lacteo: "var(--m-protein)",
  proteina: "var(--m-fat)",
  verdura: "var(--m-positive)",
};

const MUSCULOS = [...new Set(EJERCICIOS.flatMap((e) => e.musculos))]
  .slice(0, 3)
  .join(" · ");
const SERIES = EJERCICIOS.reduce((t, e) => t + e.series.length, 0);

function bg(url: string) {
  return { backgroundImage: `url(${url})` };
}

/** Una fila que se desliza con su título, como en cualquier app de series. */
function Fila({
  titulo,
  dato,
  href,
  children,
}: {
  titulo: string;
  dato?: string;
  href?: string;
  children: ReactNode;
}) {
  return (
    <section className="p-fila" aria-label={titulo}>
      <div className="p-fila-cab">
        <h2 className="p-fila-titulo">{titulo}</h2>
        {dato && <span className="m-sub m-num">{dato}</span>}
        {href && (
          <Ir href={href} className="p-fila-mas m-press" aria-label="Ver todo">
            <ChevronRight size={18} aria-hidden="true" />
          </Ir>
        )}
      </div>
      <div className="p-fila-riel">{children}</div>
    </section>
  );
}

/** Carátula de una comida: la foto recortada sobre su tono. */
function Caratula({ c, grande }: { c: EjemploComida; grande?: boolean }) {
  return (
    <span
      className="p-caratula"
      data-grande={grande ? "" : undefined}
      style={{ ["--tono" as string]: TONO[c.grupo] ?? "var(--m-accent)" }}
      aria-hidden="true"
    >
      <span className="p-caratula-foto" style={bg(FOTO[c.id] ?? "")} />
    </span>
  );
}

function Sparkline() {
  const min = Math.min(...PESOS);
  const max = Math.max(...PESOS);
  const pts = PESOS.map(
    (v, i) =>
      `${(i / (PESOS.length - 1)) * 100},${4 + ((max - v) / (max - min)) * 32}`,
  ).join(" ");
  return (
    <svg
      className="p-spark"
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline points={pts} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ───────────────────────── Cartelera (Netflix) ───────────────────────── */

function Cartelera({ ctx }: { ctx: HoyCtx }) {
  const dia = RUTINA.dias[0]!;
  return (
    <div className="p-cart">
      <section className="p-cart-hero" aria-labelledby="p-cart-titulo">
        <div className="p-cart-foto" style={bg(FONDO(4))} aria-hidden="true" />
        <header className="p-cart-top">
          <span className="p-cart-saludo">
            <span className="m-home-date">{HOY.corto}</span>
            <strong>Hola, {USUARIO.nombre}</strong>
          </span>
          <button
            type="button"
            className="p-vidrio-btn m-press"
            aria-label="Pregúntale algo a tu copiloto"
            onClick={ctx.copiloto}
          >
            <Haptic />
            <Sparkles size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="p-cart-info">
          <span className="p-cart-tag">
            <Dumbbell size={13} aria-hidden="true" /> Entreno de hoy
          </span>
          <h1 id="p-cart-titulo" className="p-cart-titulo">
            {dia.nombre}
          </h1>
          <p className="p-cart-meta m-num">
            {RUTINA.nombre} <i /> {EJERCICIOS.length} ejercicios <i /> ~26 min
          </p>
          <p className="p-cart-musc">{MUSCULOS}</p>
          <div className="p-cart-acciones">
            <Ir href={P.sesion} className="p-cart-play m-press">
              <Play size={18} fill="currentColor" aria-hidden="true" />
              Empezar
            </Ir>
            <Ir href={P.entrenar} className="p-cart-info-btn m-press">
              <Info size={18} aria-hidden="true" />
              Ver rutina
            </Ir>
          </div>
        </div>
      </section>

      <div className="p-cart-cuerpo">
        <Fila
          titulo="Tus comidas de hoy"
          dato={`${ctx.hechas.length} de ${COMIDAS.length}`}
          href={`${P.nutricion}?vista=plan`}
        >
          {COMIDAS.map((c, i) => {
            const hecha = ctx.hechas.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className="p-top m-press"
                data-hecha={hecha ? "" : undefined}
                disabled={hecha}
                onClick={() => ctx.yaComi(c.id, c.nombre)}
                aria-label={`${c.nombre}, ${c.hora}${hecha ? ", hecha" : ", marcar como comida"}`}
              >
                <Haptic />
                <span className="p-top-num m-num" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="p-top-poster">
                  <Caratula c={c} grande />
                  <span className="p-top-hora m-num">{c.hora}</span>
                  {hecha && (
                    <span className="p-top-check" aria-hidden="true">
                      <Check size={16} strokeWidth={3} />
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </Fila>

        <Fila titulo="Sigue con tu entreno" dato={`0 de ${SERIES} series`}>
          {EJERCICIOS.map((e) => (
            <Ir key={e.id} href={P.sesion} className="p-seguir m-press">
              <span className="p-seguir-img" style={bg(e.imagen)}>
                <span className="p-seguir-play" aria-hidden="true">
                  <Play size={14} fill="currentColor" />
                </span>
                <span className="p-seguir-barra" aria-hidden="true">
                  <i style={{ width: "0%" }} />
                </span>
              </span>
              <span className="p-seguir-nombre">{e.nombre}</span>
              <span className="m-sub m-num">
                {e.series.length} series · {e.musculos[0]}
              </span>
            </Ir>
          ))}
        </Fila>

        <DatosRapidos ctx={ctx} />
        <div className="p-est-cambiar">{ctx.cambiar}</div>
      </div>
    </div>
  );
}

/** Agua y peso en dos piezas sueltas, sin caja alrededor. */
function DatosRapidos({ ctx }: { ctx: HoyCtx }) {
  return (
    <div className="p-rapido-par">
      <button
        type="button"
        className="p-rapido m-press"
        onClick={ctx.agua}
        aria-label="Sumar 250 ml de agua"
      >
        <Haptic />
        <span className="p-rapido-ico" data-tono="agua" aria-hidden="true">
          <Droplet size={18} />
        </span>
        <span className="p-rapido-txt">
          <span className="m-eyebrow">Agua</span>
          <strong className="m-num">
            {litros(ctx.aguaMl)}
            <small> / {litros(METAS.aguaMl)} L</small>
          </strong>
        </span>
        <span className="p-rapido-mas m-num" aria-hidden="true">
          +250
        </span>
      </button>
      <button
        type="button"
        className="p-rapido m-press"
        onClick={ctx.abrirPeso}
        aria-label="Registrar peso"
      >
        <Haptic />
        <span className="p-rapido-ico" aria-hidden="true">
          <Scale size={18} />
        </span>
        <span className="p-rapido-txt">
          <span className="m-eyebrow">Peso</span>
          <strong className="m-num">
            {ctx.peso !== null ? ctx.peso.toLocaleString("es-CR") : "—"}
            <small> kg</small>
          </strong>
        </span>
        <span className="p-rapido-mas" aria-hidden="true">
          <ArrowUpRight size={16} />
        </span>
      </button>
    </div>
  );
}

/* ───────────────────────── Mezcla (Spotify) ───────────────────────── */

const FILTROS = ["Todo", "Entreno", "Comidas", "Progreso"] as const;
type Filtro = (typeof FILTROS)[number];

function saludo() {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

function Mezcla({ ctx }: { ctx: HoyCtx }) {
  const [filtro, setFiltro] = useState<Filtro>("Todo");
  const ver = (f: Filtro) => filtro === "Todo" || filtro === f;
  const sig = ctx.siguiente;
  const rapidos: {
    label: string;
    arte: ReactNode;
    href?: string;
    onClick?: () => void;
  }[] = [
    {
      label: RUTINA.dias[0]!.nombre + " · Full body",
      arte: <span className="p-mez-arte-foto" style={bg(FONDO(2))} />,
      href: P.sesion,
    },
    {
      label: sig ? sig.nombre : "Plan completo",
      arte: sig ? (
        <Caratula c={sig} />
      ) : (
        <span className="p-mez-arte-ico">
          <Check size={20} />
        </span>
      ),
      href: `${P.nutricion}?vista=plan`,
    },
    {
      label: "Agua",
      arte: (
        <span className="p-mez-arte-ico" data-tono="agua">
          <Droplet size={20} />
        </span>
      ),
      onClick: ctx.agua,
    },
    {
      label: "Mi progreso",
      arte: (
        <span className="p-mez-arte-ico" data-tono="bien">
          <TrendingDown size={20} />
        </span>
      ),
      href: P.progreso,
    },
    {
      label: "Explorar comidas",
      arte: (
        <span className="p-mez-arte-ico">
          <Search size={20} />
        </span>
      ),
      href: `${P.nutricion}?vista=explorar`,
    },
    {
      label: "Copiloto",
      arte: (
        <span className="p-mez-arte-ico" data-tono="acento">
          <Sparkles size={20} />
        </span>
      ),
      onClick: ctx.copiloto,
    },
  ];

  return (
    <div className="p-mez">
      <div className="p-mez-lavado" aria-hidden="true" />
      <header className="p-mez-top">
        <span className="p-mez-avatar" aria-hidden="true">
          {USUARIO.nombre.slice(0, 1)}
        </span>
        <h1 className="p-mez-hola">
          {saludo()}
          <small>{HOY.largo}</small>
        </h1>
      </header>

      <div className="p-mez-filtros" role="group" aria-label="Mostrar">
        {FILTROS.map((f) => (
          <button
            key={f}
            type="button"
            className="p-mez-filtro m-press"
            aria-pressed={filtro === f}
            onClick={() => setFiltro(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="p-mez-rapidos">
        {rapidos.map((r) => {
          const dentro = (
            <>
              <span className="p-mez-arte" aria-hidden="true">
                {r.arte}
              </span>
              <span className="p-mez-rapido-label">{r.label}</span>
            </>
          );
          return r.href ? (
            <Ir key={r.label} href={r.href} className="p-mez-rapido m-press">
              {dentro}
            </Ir>
          ) : (
            <button
              key={r.label}
              type="button"
              className="p-mez-rapido m-press"
              onClick={r.onClick}
            >
              <Haptic />
              {dentro}
            </button>
          );
        })}
      </div>

      <div className="p-mez-cuerpo">
        {ver("Entreno") && (
          <Fila titulo="Hecho para ti" href={`${P.entrenar}?vista=rutinas`}>
            {RUTINAS.map((r, i) => (
              <Ir
                key={r.id}
                href={`${P.entrenar}?vista=rutinas`}
                className="p-mix m-press"
              >
                <span
                  className="p-mix-portada"
                  style={bg(FONDO([2, 5, 6][i]!))}
                >
                  <span className="p-mix-nombre">{r.nombre}</span>
                  {r.activa && <span className="p-mix-sello">Tu rutina</span>}
                </span>
                <span className="m-sub">
                  {r.grupo} · {r.detalle}
                </span>
              </Ir>
            ))}
          </Fila>
        )}

        {ver("Comidas") && (
          <Fila
            titulo="Tus comidas de hoy"
            dato={`${kcal(ctx.restantes)} kcal por comer`}
          >
            {COMIDAS.map((c) => {
              const hecha = ctx.hechas.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className="p-mix m-press"
                  data-hecha={hecha ? "" : undefined}
                  disabled={hecha}
                  onClick={() => ctx.yaComi(c.id, c.nombre)}
                >
                  <Haptic />
                  <Caratula c={c} grande />
                  <span className="p-mix-titulo">{c.nombre}</span>
                  <span className="m-sub m-num">
                    {hecha ? "Hecha" : `${c.hora} · ${kcal(c.kcal)} kcal`}
                  </span>
                </button>
              );
            })}
          </Fila>
        )}

        {ver("Progreso") && (
          <section className="p-mez-progreso" aria-label="Tu progreso">
            <Ir href={P.progreso} className="p-mez-peso m-press">
              <span className="m-eyebrow">Tu peso</span>
              <strong className="m-num">
                {(ctx.peso ?? PESO.kg).toLocaleString("es-CR")}
                <small> kg</small>
              </strong>
              <span className="m-home-change m-num" data-tone="positive">
                −{Math.abs(PESO.cambio).toLocaleString("es-CR")} kg {PESO.lapso}
              </span>
              <Sparkline />
            </Ir>
          </section>
        )}

        <div className="p-est-cambiar">{ctx.cambiar}</div>
      </div>

      {sig && (
        <div className="p-mini" role="region" aria-label="Siguiente comida">
          <Caratula c={sig} />
          <span className="p-mini-txt">
            <span className="p-mini-label m-num">
              Siguiente · {sig.hora} · {kcal(sig.kcal)} kcal
            </span>
            <span className="p-mini-nombre">{sig.nombre}</span>
          </span>
          <button
            type="button"
            className="p-mini-btn m-press"
            aria-label={`Ya comí ${sig.nombre}`}
            onClick={() => ctx.yaComi(sig.id, sig.nombre)}
          >
            <Haptic />
            <Check size={18} strokeWidth={3} aria-hidden="true" />
          </button>
          <span className="p-mini-avance" aria-hidden="true">
            <i style={{ transform: `scaleX(${Math.min(1, ctx.fraccion)})` }} />
          </span>
        </div>
      )}
    </div>
  );
}

/* ─────────────────── Portada (Disney+ y Apple TV) ─────────────────── */

function Portada({ ctx }: { ctx: HoyCtx }) {
  const riel = useRef<HTMLDivElement>(null);
  const [activa, setActiva] = useState(0);
  const sig = ctx.siguiente;

  // El punto activo sigue a la diapositiva que más se ve (sin oír el scroll).
  useEffect(() => {
    const el = riel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas)
          if (e.isIntersecting)
            setActiva(Number((e.target as HTMLElement).dataset.i));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-i]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [sig?.id]);

  const ir = (i: number) => {
    const s = riel.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    s?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  };

  const secciones = [
    { label: "Entrenar", icon: Dumbbell, href: P.entrenar },
    { label: "Comidas", icon: Utensils, href: `${P.nutricion}?vista=plan` },
    { label: "Progreso", icon: TrendingDown, href: P.progreso },
    { label: "Explorar", icon: Search, href: `${P.nutricion}?vista=explorar` },
    { label: "Cambiar hoy", icon: SlidersHorizontal, href: null },
    { label: "Copiloto", icon: Sparkles, href: null },
  ] as const;

  const quedan = COMIDAS.filter((c) => !ctx.hechas.includes(c.id));

  return (
    <div className="p-por">
      <div className="m-home-glow" aria-hidden="true" />
      <header className="m-home-head">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="m-home-date">{HOY.corto}</div>
          <h1 className="m-home-hello">Hola, {USUARIO.nombre}</h1>
        </div>
        <button
          type="button"
          className="p-vidrio-btn m-press"
          aria-label="Pregúntale algo a tu copiloto"
          onClick={ctx.copiloto}
        >
          <Haptic />
          <Sparkles size={20} aria-hidden="true" />
        </button>
      </header>

      <div
        className="p-por-riel"
        ref={riel}
        aria-roledescription="carrusel"
        aria-label="Lo de hoy"
      >
        <article className="p-por-slide" data-i="0" aria-label="Entreno de hoy">
          <span
            className="p-por-foto"
            style={bg(FONDO(1))}
            aria-hidden="true"
          />
          <span className="p-por-info">
            <span className="p-cart-tag">Entreno de hoy</span>
            <strong className="p-por-titulo">{RUTINA.dias[0]!.nombre}</strong>
            <span className="p-por-meta m-num">
              {EJERCICIOS.length} ejercicios · {SERIES} series · ~26 min
            </span>
            <Ir href={P.sesion} className="m-home-go m-press">
              Empezar entreno
              <span className="m-home-go-disc" aria-hidden="true">
                <Play size={14} fill="currentColor" />
              </span>
            </Ir>
          </span>
        </article>

        <article
          className="p-por-slide"
          data-i="1"
          data-comida=""
          aria-label="Siguiente comida"
          style={{
            ["--tono" as string]: sig
              ? (TONO[sig.grupo] ?? "var(--m-accent)")
              : "var(--m-positive)",
          }}
        >
          {sig && (
            <span
              className="p-por-plato"
              style={bg(FOTO[sig.id] ?? "")}
              aria-hidden="true"
            />
          )}
          <span className="p-por-info">
            <span className="p-cart-tag">
              {sig ? `Siguiente · ${sig.hora}` : "Plan del día"}
            </span>
            <strong className="p-por-titulo">
              {sig ? sig.nombre : "Completo"}
            </strong>
            <span className="p-por-meta m-num">
              {kcal(ctx.restantes)} kcal restantes hoy
            </span>
            {sig && (
              <button
                type="button"
                className="m-home-go m-press"
                onClick={() => ctx.yaComi(sig.id, sig.nombre)}
              >
                <Haptic />
                Ya comí
                <span className="m-home-go-disc" aria-hidden="true">
                  <Check size={16} strokeWidth={3} />
                </span>
              </button>
            )}
          </span>
        </article>

        <article className="p-por-slide" data-i="2" aria-label="Tu progreso">
          <span
            className="p-por-foto"
            style={bg(FONDO(6))}
            aria-hidden="true"
          />
          <span className="p-por-info">
            <span className="p-cart-tag">Tu progreso</span>
            <strong className="p-por-titulo m-num">
              −{Math.abs(PESO.cambio).toLocaleString("es-CR")} kg
            </strong>
            <span className="p-por-meta m-num">
              {PESO.lapso} · del {PESO.desde} al {PESO.hasta}
            </span>
            <Ir href={P.progreso} className="m-home-go m-press">
              Ver progreso
              <span className="m-home-go-disc" aria-hidden="true">
                <ArrowUpRight size={16} strokeWidth={2.4} />
              </span>
            </Ir>
          </span>
        </article>
      </div>

      <div className="p-por-puntos" role="group" aria-label="Diapositivas">
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ir a la ${i + 1}`}
            aria-current={activa === i ? "true" : undefined}
            onClick={() => ir(i)}
          />
        ))}
      </div>

      <div className="p-por-cuerpo">
        <div className="p-por-marcas" role="group" aria-label="Ir a">
          {secciones.map(({ label, icon: Icon, href }) => {
            const dentro = (
              <>
                <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
              </>
            );
            return href ? (
              <Ir key={label} href={href} className="p-por-marca m-press">
                {dentro}
              </Ir>
            ) : (
              <button
                key={label}
                type="button"
                className="p-por-marca m-press"
                onClick={label === "Copiloto" ? ctx.copiloto : ctx.abrirCambiar}
              >
                <Haptic />
                {dentro}
              </button>
            );
          })}
        </div>

        {quedan.length > 0 && (
          <Fila titulo="A continuación" dato={`${quedan.length} comidas`}>
            {quedan.map((c) => (
              <button
                key={c.id}
                type="button"
                className="p-sigue m-press"
                onClick={() => ctx.yaComi(c.id, c.nombre)}
                aria-label={`${c.nombre}, ${c.hora}, marcar como comida`}
              >
                <Haptic />
                <span
                  className="p-sigue-arte"
                  style={{ ["--tono" as string]: TONO[c.grupo] }}
                >
                  <span className="p-caratula-foto" style={bg(FOTO[c.id]!)} />
                  <span className="p-sigue-hora m-num">{c.hora}</span>
                </span>
                <span className="p-mix-titulo">{c.nombre}</span>
                <span className="m-sub m-num">
                  {c.tipo} · {kcal(c.kcal)} kcal
                </span>
              </button>
            ))}
          </Fila>
        )}

        <DatosRapidos ctx={ctx} />
        <div className="p-est-cambiar">{ctx.cambiar}</div>
      </div>
    </div>
  );
}

export function HoyEstilo({
  estilo,
  ctx,
}: {
  estilo: Exclude<Estilo, "actual">;
  ctx: HoyCtx;
}) {
  if (estilo === "cartelera") return <Cartelera ctx={ctx} />;
  if (estilo === "mezcla") return <Mezcla ctx={ctx} />;
  return <Portada ctx={ctx} />;
}
