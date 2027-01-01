"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { markNav } from "@/mobile/nav-direction";
import { triggerHaptic } from "@/lib/haptics";
import { Tag } from "@/mobile/ui/display";
import { Haptic } from "@/mobile/ui/haptic";
import { Sheet } from "@/mobile/ui/sheet";
import { BIBLIOTECA, DIAS_RUTINAS, RUTINAS, type EjemploFicha } from "../datos";
import { usePrototipo } from "../estado";
import { P } from "../rutas";
import { Ir } from "../ui";

export const RUTAS_ENTRENAR = {
  rutinas: `${P.entrenar}?vista=rutinas`,
  biblioteca: `${P.entrenar}?vista=biblioteca`,
  rutina: (id: string) => `${P.entrenar}?vista=rutinas&rutina=${id}`,
  ejercicio: (id: string, desde: string) =>
    `${desde}${desde.includes("?") ? "&" : "?"}ejercicio=${id}`,
};

const GRUPOS = [
  "Pecho",
  "Espalda",
  "Hombros",
  "Cuádriceps",
  "Glúteos",
  "Bíceps",
  "Tríceps",
  "Abdominales",
];

/** «Volver»: como el de la app, con la animación hacia atrás. */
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

function Miniatura({ f }: { f: EjemploFicha }) {
  return (
    <span className="m-thumb" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- foto del catálogo */}
      <img src={f.imagen} alt="" loading="lazy" />
    </span>
  );
}

function FilaEjercicio({
  f,
  sub,
  desde,
  trail,
}: {
  f: EjemploFicha;
  sub: string;
  desde: string;
  trail?: React.ReactNode;
}) {
  return (
    <Ir
      href={RUTAS_ENTRENAR.ejercicio(f.id, desde)}
      className="m-list-row m-press"
    >
      <Miniatura f={f} />
      <span className="m-list-row-main">
        <span className="m-list-row-title">{f.nombre}</span>
        <span className="m-list-row-sub">{sub}</span>
      </span>
      {trail}
      <ChevronRight className="m-chevron" size={18} aria-hidden="true" />
    </Ir>
  );
}

const ficha = (id: string) => BIBLIOTECA.find((b) => b.id === id)!;

/** Una rutina por dentro: sus días y ejercicios; cada uno abre su ficha. */
export function VistaRutina({ id }: { id: string }) {
  const p = usePrototipo();
  const [cambiar, setCambiar] = useState(false);
  const rutina = RUTINAS.find((r) => r.id === id) ?? RUTINAS[0]!;
  const activa = RUTINAS.find((r) => r.id === p.rutinaActiva) ?? RUTINAS[0]!;
  const esActiva = rutina.id === activa.id;
  const dias = DIAS_RUTINAS[rutina.id] ?? [];
  const desde = RUTAS_ENTRENAR.rutina(rutina.id);
  const total = dias.reduce((t, d) => t + d.ejercicios.length, 0);

  return (
    <div className="m-screen" data-m-fullscreen="">
      <header className="m-step-head">
        <Volver href={RUTAS_ENTRENAR.rutinas} />
        <h1 className="m-title" style={{ fontSize: 26 }}>
          {rutina.nombre}
        </h1>
      </header>
      <div className="m-body m-stagger">
        <div className="m-row" style={{ gap: 8, flexWrap: "wrap" }}>
          {esActiva && <Tag tone="accent">Activa</Tag>}
          <Tag>{rutina.grupo}</Tag>
          <span className="m-sub">
            {dias.length} días · {total} ejercicios
          </span>
        </div>

        {dias.map((d, i) => (
          <section
            key={d.nombre}
            className="m-stack"
            aria-labelledby={`p-dia-${i}`}
          >
            <div>
              <h2 id={`p-dia-${i}`} className="m-section">
                {d.nombre}
              </h2>
              <p className="m-sub">{d.enfasis}</p>
            </div>
            {d.ejercicios.map((e) => {
              const f = ficha(e.id);
              return (
                <FilaEjercicio
                  key={e.id + e.esquema}
                  f={f}
                  sub={`${e.esquema} · ${f.musculo}`}
                  desde={desde}
                />
              );
            })}
          </section>
        ))}

        <div className="m-pref-card">
          <button
            type="button"
            className="m-pref-row m-press"
            style={{ width: "100%", textAlign: "left" }}
            onClick={() =>
              p.pendiente(
                "Editar la rutina",
                "El editor actual de la rutina: cambiar ejercicios, series y días, con el antes y el después antes de guardar.",
              )
            }
          >
            <Pencil size={18} aria-hidden="true" style={{ flex: "none" }} />
            <span className="m-pref-label" style={{ flex: 1 }}>
              Editar la rutina
            </span>
            <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="m-pref-row m-press"
            style={{ width: "100%", textAlign: "left" }}
            onClick={() => p.abrir({ tipo: "preguntar", seccion: "entrenar" })}
          >
            <MessageCircle
              size={18}
              aria-hidden="true"
              style={{ flex: "none" }}
            />
            <span className="m-pref-label" style={{ flex: 1 }}>
              Preguntar sobre esta rutina
            </span>
            <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
          </button>
        </div>

        <div className="m-active-spacer" />
      </div>

      <div className="m-step-foot">
        {esActiva ? (
          <Ir href={P.sesion} className="m-btn m-press" data-variant="primary">
            <Play size={16} fill="currentColor" aria-hidden="true" />
            Empezar {dias[0]?.nombre ?? "entreno"}
          </Ir>
        ) : (
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            onClick={() => setCambiar(true)}
          >
            <Haptic />
            Usar esta rutina
          </button>
        )}
      </div>

      {/* Cambiar de rutina es un cambio de plan: antes y después, y tu «sí». */}
      <Sheet
        open={cambiar}
        onOpenChange={setCambiar}
        title="¿Cambiar tu rutina?"
        description="Tus sesiones pasadas se quedan en el historial."
      >
        <div className="m-stack" style={{ gap: 14 }}>
          <div className="m-card" data-size="sm">
            <div className="m-row" style={{ gap: 10, alignItems: "center" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span className="m-eyebrow">Antes</span>
                <div className="m-list-row-title">{activa.nombre}</div>
                <div className="m-list-row-sub">{activa.detalle}</div>
              </div>
              <ArrowRight size={18} aria-hidden="true" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <span className="m-eyebrow" data-tone="accent">
                  Después
                </span>
                <div className="m-list-row-title">{rutina.nombre}</div>
                <div className="m-list-row-sub">{rutina.detalle}</div>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            data-block=""
            onClick={() => {
              const antes = p.rutinaActiva;
              triggerHaptic("success");
              p.set({ rutinaActiva: rutina.id });
              setCambiar(false);
              toast(`${rutina.nombre} es tu rutina activa`, {
                action: {
                  label: "Deshacer",
                  onClick: () => p.set({ rutinaActiva: antes }),
                },
              });
            }}
          >
            <Haptic />
            Sí, cambiar
          </button>
          <button
            type="button"
            className="m-btn m-press"
            data-variant="ghost"
            data-block=""
            onClick={() => setCambiar(false)}
          >
            Seguir con {activa.nombre}
          </button>
        </div>
      </Sheet>
    </div>
  );
}

/** La biblioteca dentro de Rutinas: buscar, filtrar por músculo y abrir. */
export function VistaBiblioteca() {
  const p = usePrototipo();
  const [q, setQ] = useState("");
  const [grupo, setGrupo] = useState<string | null>(null);
  const [soloFav, setSoloFav] = useState(false);
  const [filtros, setFiltros] = useState(false);
  const texto = q.trim().toLowerCase();
  const lista = BIBLIOTECA.filter(
    (f) =>
      (!grupo || f.musculo === grupo) &&
      (!soloFav || p.favoritos.includes(f.id)) &&
      (!texto ||
        `${f.nombre} ${f.musculo} ${f.secundarios.join(" ")} ${f.equipo}`
          .toLowerCase()
          .includes(texto)),
  );
  const enRutina = new Set(
    (DIAS_RUTINAS[p.rutinaActiva] ?? []).flatMap((d) =>
      d.ejercicios.map((e) => e.id),
    ),
  );

  return (
    <div className="m-screen">
      <header className="m-step-head">
        <Volver href={RUTAS_ENTRENAR.rutinas} />
        <h1 className="m-title" style={{ fontSize: 26 }}>
          Biblioteca
        </h1>
      </header>
      <div className="m-body">
        <div className="m-row" style={{ gap: 10 }}>
          <label className="m-search" style={{ flex: 1 }}>
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Buscar ejercicio</span>
            <input
              type="search"
              placeholder="Buscar ejercicio o músculo"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="m-filter-btn m-press"
            aria-label={
              grupo ? "Filtrar por músculo (1 activo)" : "Filtrar por músculo"
            }
            aria-haspopup="dialog"
            data-on={grupo ? "" : undefined}
            onClick={() => setFiltros(true)}
          >
            <Haptic />
            <SlidersHorizontal size={18} aria-hidden="true" />
            {grupo && <span className="m-filter-count">1</span>}
          </button>
        </div>

        {grupo && (
          <div className="m-active-filters">
            <button
              type="button"
              className="m-active-filter m-press"
              aria-label={`Quitar ${grupo}`}
              onClick={() => setGrupo(null)}
            >
              {grupo}
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="m-row">
          <button
            type="button"
            className="m-filter m-press"
            aria-current={!soloFav ? "page" : undefined}
            onClick={() => setSoloFav(false)}
          >
            <Haptic />
            Todos
          </button>
          <button
            type="button"
            className="m-filter m-press"
            aria-current={soloFav ? "page" : undefined}
            onClick={() => setSoloFav(true)}
          >
            <Haptic />
            Favoritos
          </button>
          <span style={{ flex: 1 }} />
          <span className="m-sub">
            {lista.length} {lista.length === 1 ? "ejercicio" : "ejercicios"}
          </span>
        </div>

        {lista.length === 0 && (
          <p className="m-sub">
            {soloFav
              ? "Aún no tienes favoritos. Toca el corazón en la ficha de un ejercicio."
              : "No hay ejercicios con esa búsqueda. Prueba con el músculo o el equipo."}
          </p>
        )}

        <div className="m-stack m-stagger">
          {lista.map((f) => (
            <FilaEjercicio
              key={f.id}
              f={f}
              sub={`${f.musculo} · ${f.equipo}`}
              desde={RUTAS_ENTRENAR.biblioteca}
              trail={
                <>
                  {enRutina.has(f.id) && <Tag>En rutina</Tag>}
                  {p.favoritos.includes(f.id) && (
                    <Heart
                      size={16}
                      className="m-accent-text"
                      fill="currentColor"
                      aria-label="Favorito"
                    />
                  )}
                </>
              }
            />
          ))}
        </div>
      </div>

      <Sheet
        open={filtros}
        onOpenChange={setFiltros}
        title="Filtrar por músculo"
      >
        <div className="m-filter-sheet">
          <div className="m-filter-grid">
            {GRUPOS.map((g) => (
              <button
                key={g}
                type="button"
                className="m-chip-toggle m-press"
                aria-pressed={grupo === g}
                style={{ height: 48 }}
                onClick={() => {
                  setGrupo(grupo === g ? null : g);
                  setFiltros(false);
                }}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/** La ficha del ejercicio: la de la app (foto, resumen, músculos, énfasis). */
export function FichaEjercicio({ id, volver }: { id: string; volver: string }) {
  const p = usePrototipo();
  const [agregar, setAgregar] = useState(false);
  const f = BIBLIOTECA.find((b) => b.id === id);
  if (!f) return null;
  const fav = p.favoritos.includes(f.id);
  const [primera, ...resto] = f.resumen.split(/(?<=\.)\s+/);
  const dias = DIAS_RUTINAS[p.rutinaActiva] ?? [];

  return (
    <div className="m-active" data-m-fullscreen="">
      <div className="m-active-hero" style={{ height: 320 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- foto del catálogo */}
        <img src={f.imagen} alt="" className="m-active-photo" />
        <div className="m-active-fade" aria-hidden="true" />
        <div className="m-active-top">
          <Volver href={volver} glass />
          <button
            type="button"
            className="m-icon-btn m-press"
            data-glass=""
            aria-pressed={fav}
            aria-label={fav ? "Quitar de favoritos" : "Agregar a favoritos"}
            onClick={() => {
              triggerHaptic("light");
              p.set((d) => ({
                favoritos: fav
                  ? d.favoritos.filter((x) => x !== f.id)
                  : [...d.favoritos, f.id],
              }));
            }}
          >
            <Haptic />
            <Heart
              size={20}
              aria-hidden="true"
              className={fav ? "m-accent-text" : undefined}
              fill={fav ? "currentColor" : "none"}
            />
          </button>
        </div>
        <div className="m-active-title">
          <div className="m-sub">Biblioteca · {f.musculo}</div>
          <h1 className="m-active-name">{f.nombre}</h1>
        </div>
      </div>

      <div className="m-body m-stagger" style={{ paddingTop: 14, gap: 18 }}>
        <p className="m-ex-lead">
          <strong>{primera}</strong>
          {resto.length ? ` ${resto.join(" ")}` : null}
        </p>

        <section
          className="m-stack"
          style={{ gap: 12 }}
          aria-labelledby="p-ex-musculos"
        >
          <h2 id="p-ex-musculos" className="m-section">
            Músculos
          </h2>
          <div className="m-ex-muscle-group">
            <h3 className="m-ex-muscle-title">Principales</h3>
            <div className="m-muscles">
              <span className="m-muscle" data-primary="">
                {f.musculo}
              </span>
            </div>
          </div>
          {f.secundarios.length > 0 && (
            <div className="m-ex-muscle-group">
              <h3 className="m-ex-muscle-title">Secundarios</h3>
              <div className="m-muscles">
                {f.secundarios.map((m) => (
                  <span key={m} className="m-muscle" data-secondary="">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section
          className="m-stack"
          style={{ gap: 10 }}
          aria-labelledby="p-ex-enfasis"
        >
          <h2 id="p-ex-enfasis" className="m-section">
            Énfasis
          </h2>
          <ul className="m-ex-cues">
            {f.tecnica.map((c) => (
              <li key={c}>
                <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className="m-sub">Equipo: {f.equipo}</p>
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
          Agregar a mi rutina
        </button>
      </div>

      <Sheet
        open={agregar}
        onOpenChange={setAgregar}
        title="¿A qué día lo agregas?"
        description="Se agrega con 3 series; lo ajustas en la rutina."
      >
        <div className="m-stack" style={{ gap: 8 }}>
          {dias.map((d) => (
            <button
              key={d.nombre}
              type="button"
              className="m-option-card m-press"
              style={{ minHeight: 56 }}
              onClick={() => {
                setAgregar(false);
                p.pendiente(
                  `Agregar a ${d.nombre}`,
                  `En la app ves ${d.nombre} antes y después de agregar ${f.nombre}, y se guarda solo con tu «sí».`,
                );
              }}
            >
              <span className="m-list-row-main">
                <span className="m-list-row-title">{d.nombre}</span>
                <span className="m-list-row-sub">
                  {d.enfasis} · {d.ejercicios.length} ejercicios
                </span>
              </span>
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
