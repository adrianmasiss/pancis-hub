"use client";

import { useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  ChevronRight,
  Clock,
  Dumbbell,
  FileUp,
  HeartPulse,
  Layers,
  ListChecks,
  ListFilter,
  Plane,
  Play,
  Plus,
  Rotate3d,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { ModuleTabs } from "@/mobile/shell/module-tabs";
import { WeekStrip } from "@/mobile/screens/training/week";
import { ExerciseModel } from "@/mobile/ui/exercise-model";
import { Fab } from "@/mobile/ui/fab";
import { Haptic } from "@/mobile/ui/haptic";
import { Sheet } from "@/mobile/ui/sheet";
import { Tag } from "@/mobile/ui/display";
import {
  EJERCICIOS,
  HISTORIAL_ENTRENO,
  RUTINA,
  RUTINAS,
  SEMANA,
} from "../datos";
import { usePrototipo } from "../estado";
import { P } from "../rutas";
import { Encabezado, Ir, Pista, Seccion } from "../ui";
import cuerpo from "../img/cuerpo.png";
import {
  FichaEjercicio,
  RUTAS_ENTRENAR,
  VistaBiblioteca,
  VistaRutina,
} from "./biblioteca";

const TABS = [
  { id: "hoy", label: "Hoy", href: P.entrenar },
  { id: "rutinas", label: "Rutinas", href: `${P.entrenar}?vista=rutinas` },
  {
    id: "historial",
    label: "Historial",
    href: `${P.entrenar}?vista=historial`,
  },
] as const;

const MUSCULOS = EJERCICIOS.map((e) => ({
  primaryMuscle: e.primario,
  secondaryMuscles: e.secundarios,
}));

function Cardio() {
  const { pendiente, vacio } = usePrototipo();
  return (
    <section className="m-card" aria-labelledby="p-cardio">
      <div
        className="m-row"
        style={{ justifyContent: "space-between", alignItems: "flex-start" }}
      >
        <div className="m-stack" style={{ gap: 4 }}>
          <span className="m-eyebrow" data-tone="accent">
            Cardio · esta semana
          </span>
          <h2 id="p-cardio" className="m-card-title">
            {vacio("entrenar") ? "Meta: 2–3 sesiones" : "0 de 2–3 sesiones"}
          </h2>
          <p className="m-sub">Te faltan 2 sesiones para la meta</p>
        </div>
        <HeartPulse size={26} aria-hidden="true" />
      </div>
      <button
        type="button"
        className="m-btn m-press"
        data-block=""
        onClick={() =>
          pendiente(
            "Registrar cardio",
            "El registro de cardio es la hoja actual de Entrenar › Cardio, sin cambios.",
          )
        }
      >
        <Plus size={16} aria-hidden="true" />
        Registrar cardio
      </button>
    </section>
  );
}

/**
 * La figura del día: una imagen fija, transparente, del mismo maniquí. El 3D
 * carga solo al tocar «Ver en 3D», así la pantalla abre más rápido.
 */
function Figura() {
  const [tres, setTres] = useState(false);
  if (tres)
    return (
      <ExerciseModel exercises={MUSCULOS} compact className="m-day-model" />
    );
  return (
    <div className="m-day-model p-figura">
      <Image
        src={cuerpo}
        alt="Músculos de hoy: pecho, cuádriceps y espalda"
        className="p-figura-img"
        sizes="160px"
        priority
      />
      <button
        type="button"
        className="m-chip m-press p-figura-3d"
        onClick={() => setTres(true)}
      >
        <Haptic />
        <Rotate3d size={14} aria-hidden="true" />
        Ver en 3D
      </button>
    </div>
  );
}

function Hoy() {
  const p = usePrototipo();
  if (p.vacio("entrenar")) {
    return (
      <div className="m-body m-stagger">
        <section className="m-card" data-glow="">
          <div className="m-eyebrow" data-tone="accent">
            Sin rutina todavía
          </div>
          <h2 className="m-card-title">Tu primera rutina empieza aquí</h2>
          <p className="m-sheet-text">
            Te recomendamos crearla con IA: usa tus días, tu equipo y el Método
            AMS. Tarda 1 minuto y puedes cambiarla cuando quieras.
          </p>
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            data-block=""
            onClick={() => {
              p.marcarPaso("rutina");
              p.pendiente(
                "Crear con IA",
                "El cuestionario de la rutina con IA, sin cambios. Al terminarlo vuelves aquí con tu rutina lista y «Elegir tu rutina» queda marcado en Primeros pasos.",
              );
            }}
          >
            <Sparkles size={18} aria-hidden="true" />
            Crear mi rutina con IA
          </button>
          <Ir
            href={`${P.entrenar}?vista=rutinas`}
            className="m-btn m-press"
            data-variant="ghost"
            data-block=""
          >
            Ver otras formas
          </Ir>
        </section>
        <Cardio />
      </div>
    );
  }
  return (
    <div className="m-body m-stagger">
      <section className="m-card" data-glow="" aria-labelledby="p-today-title">
        <Pista seccion="entrenar" lado="below">
          <WeekStrip week={SEMANA} />
        </Pista>
        <hr className="m-divider" />
        <div className="m-day-split">
          <div className="m-day-info">
            <div>
              <div className="m-eyebrow" data-tone="accent">
                Hoy · Día 1
              </div>
              <h2 id="p-today-title" className="m-card-title" data-size="lg">
                {RUTINA.dias[0]!.nombre}
              </h2>
            </div>
            <dl className="m-day-stats">
              {[
                {
                  icon: Dumbbell,
                  value: EJERCICIOS.length,
                  label: "Ejercicios",
                },
                { icon: Layers, value: 10, label: "Series" },
                { icon: Clock, value: "~26", unit: "min", label: "Duración" },
              ].map(({ icon: Icon, value, unit, label }) => (
                <div key={label} className="m-day-stat">
                  <dt className="m-day-stat-label">{label}</dt>
                  <dd className="m-day-stat-value m-num">
                    <Icon size={16} strokeWidth={2} aria-hidden="true" />
                    {value}
                    {unit && <small>{unit}</small>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <Figura />
        </div>
        <Ir
          href={P.sesion}
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
        >
          <Play size={16} fill="currentColor" aria-hidden="true" />
          Empezar entrenamiento
        </Ir>
        <Ir href={P.sesion} className="m-link" style={{ alignSelf: "center" }}>
          O entrena libre, sin rutina
        </Ir>
      </section>

      <Cardio />
    </div>
  );
}

const FILTROS = ["Todas", "Del coach", "Con IA", "A mano", "Modo viaje"];

function Rutinas() {
  const p = usePrototipo();
  const [filtrar, setFiltrar] = useState(false);
  const [filtro, setFiltro] = useState("Todas");
  const vacio = p.vacio("entrenar");
  const lista = vacio
    ? []
    : RUTINAS.filter((r) => filtro === "Todas" || r.grupo === filtro);
  return (
    <div className="m-body m-stagger">
      {/* La biblioteca, a mano: el buscador la abre. */}
      <Ir
        href={RUTAS_ENTRENAR.biblioteca}
        className="m-search m-press p-buscar-link"
      >
        <Search size={18} aria-hidden="true" />
        <span>Buscar en la biblioteca de ejercicios</span>
      </Ir>
      <div className="m-row" style={{ justifyContent: "space-between" }}>
        <p className="m-sub">
          {vacio
            ? "Aún no tienes rutinas"
            : `${lista.length} rutinas${filtro !== "Todas" ? ` · ${filtro}` : ""}`}
        </p>
        {!vacio && (
          <button
            type="button"
            className="m-btn m-press"
            data-variant="soft"
            onClick={() => setFiltrar(true)}
          >
            <ListFilter size={16} aria-hidden="true" />
            Filtrar
          </button>
        )}
      </div>
      {vacio && (
        <section className="m-card">
          <p className="m-sheet-text">
            Toca «+» para crear tu rutina con IA, armarla a mano, importar la de
            tu coach o preparar un modo viaje.
          </p>
        </section>
      )}
      {lista.map((r) => (
        <Ir
          key={r.id}
          href={RUTAS_ENTRENAR.rutina(r.id)}
          className="m-list-row m-press"
        >
          <span className="m-list-row-main">
            <span className="m-list-row-title">{r.nombre}</span>
            <span className="m-list-row-sub">
              {r.grupo} · {r.detalle}
            </span>
          </span>
          {r.id === p.rutinaActiva && <Tag tone="accent">Activa</Tag>}
          <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
        </Ir>
      ))}
      <section className="m-stack" aria-labelledby="p-mas-rut">
        <h2 id="p-mas-rut" className="m-eyebrow">
          Más
        </h2>
        <Ir href={RUTAS_ENTRENAR.biblioteca} className="m-list-row m-press">
          <BookOpen size={18} aria-hidden="true" />
          <span className="m-list-row-main">
            <span className="m-list-row-title">Biblioteca de ejercicios</span>
            <span className="m-list-row-sub">
              Cada ejercicio con su técnica
            </span>
          </span>
          <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
        </Ir>
        <button
          type="button"
          className="m-list-row m-press"
          onClick={() =>
            p.pendiente(
              "Cuánto sube la carga",
              "El ajuste de cuánto sube el peso entre sesiones, hoy dentro de Rutinas, sin cambios.",
            )
          }
        >
          <TrendingUp size={18} aria-hidden="true" />
          <span className="m-list-row-main">
            <span className="m-list-row-title">Cuánto sube la carga</span>
            <span className="m-list-row-sub">
              Entre una sesión y la siguiente
            </span>
          </span>
          <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
        </button>
      </section>
      <Fab
        label="Agregar rutina"
        actions={[
          {
            label: "Crear con IA",
            sub: "Con tus días, tu equipo y el método.",
            icon: Sparkles,
            tone: "ia",
            onClick: () =>
              p.pendiente(
                "Crear con IA",
                "El cuestionario de la rutina con IA, sin cambios.",
              ),
          },
          {
            label: "Armar a mano",
            sub: "Con la guía del método.",
            icon: ListChecks,
            onClick: () =>
              p.pendiente(
                "Armar a mano",
                "El armador actual, sin el párrafo largo y sin códigos internos a la vista.",
              ),
          },
          {
            label: "Importar del coach",
            sub: "PDF, foto o texto.",
            icon: FileUp,
            onClick: () => p.pendiente("Importar del coach"),
          },
          {
            label: "Modo viaje",
            sub: "Rutina temporal con lo que tengas.",
            icon: Plane,
            onClick: () =>
              p.pendiente(
                "Modo viaje",
                "Elegir fechas y equipo del viaje; al volver, sigue tu rutina de siempre.",
              ),
          },
        ]}
      />
      <Sheet open={filtrar} onOpenChange={setFiltrar} title="Filtrar rutinas">
        <div className="m-chips" role="group" aria-label="Origen de la rutina">
          {FILTROS.map((f) => (
            <button
              key={f}
              type="button"
              className="m-chip-toggle m-press"
              aria-pressed={filtro === f}
              style={{ height: 48 }}
              onClick={() => {
                setFiltro(f);
                setFiltrar(false);
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

function Historial() {
  const p = usePrototipo();
  if (p.vacio("entrenar"))
    return (
      <div className="m-body">
        <section className="m-card">
          <p className="m-sheet-text">
            Aquí verás cada sesión que hagas, día por día.
          </p>
        </section>
      </div>
    );
  return (
    <div className="m-body m-stagger">
      <p className="m-sub">
        Diciembre · 0 entrenos este mes · último el 23 oct
      </p>
      {HISTORIAL_ENTRENO.map((s) => (
        <button
          key={s.id}
          type="button"
          className="m-list-row m-press"
          onClick={() =>
            p.pendiente(
              `${s.dia} · ${s.fecha}`,
              "El detalle de la sesión es la pantalla actual del Historial, sin cambios.",
            )
          }
        >
          <span className="m-list-row-main">
            <span className="m-list-row-title">
              {s.fecha} · {s.dia}
            </span>
            <span className="m-list-row-sub m-num">{s.detalle}</span>
          </span>
          <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

function EntrenarDatos() {
  const params = useSearchParams();
  const vista = params.get("vista") ?? "hoy";
  const rutina = params.get("rutina");
  const ejercicio = params.get("ejercicio");
  const { vacio } = usePrototipo();
  if (ejercicio) {
    const volver = new URLSearchParams(params);
    volver.delete("ejercicio");
    return <FichaEjercicio id={ejercicio} volver={`${P.entrenar}?${volver}`} />;
  }
  if (vista === "biblioteca") return <VistaBiblioteca />;
  if (vista === "rutinas" && rutina) return <VistaRutina id={rutina} />;
  const tab = vista === "rutinas" || vista === "historial" ? vista : "hoy";
  return (
    <div className="m-screen">
      <Encabezado
        titulo="Entrenar"
        subtitulo={vacio("entrenar") ? "Sin rutina" : RUTINA.nombre}
        seccion="entrenar"
      />
      <ModuleTabs label="Secciones de Entrenar" tabs={TABS} active={tab} />
      {tab === "rutinas" ? (
        <Rutinas />
      ) : tab === "historial" ? (
        <Historial />
      ) : (
        <Hoy />
      )}
    </div>
  );
}

export function PantallaEntrenar() {
  return (
    <Seccion id="entrenar">
      <EntrenarDatos />
    </Seccion>
  );
}
