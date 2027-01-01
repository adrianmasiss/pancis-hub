"use client";

import { useState } from "react";
import { ChevronRight, Download, LogOut } from "lucide-react";
import { Segmented, Switch } from "@/mobile/ui/controls";
import { Sheet } from "@/mobile/ui/sheet";
import { MOBILE_ACCENTS } from "@/mobile/accent";
import { METHOD_CREDITS } from "@/features/method/credits";
import { PESO, RUTINA, USUARIO } from "../datos";
import { usePrototipo } from "../estado";
import { P } from "../rutas";
import { Encabezado, Ir, Pista, Seccion } from "../ui";

type Fila = {
  label: string;
  value?: string;
  href?: string;
  pendiente?: string;
  texto?: string;
};

function Grupo({
  id,
  titulo,
  filas,
}: {
  id: string;
  titulo: string;
  filas: Fila[];
}) {
  const { pendiente } = usePrototipo();
  return (
    <section className="m-pref-group" aria-labelledby={id}>
      <h2 id={id} className="m-eyebrow m-pref-title">
        {titulo}
      </h2>
      <div className="m-pref-card">
        {filas.map((f) => {
          const inner = (
            <>
              <span className="m-pref-label">{f.label}</span>
              {f.value && <span className="m-pref-value">{f.value}</span>}
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </>
          );
          return f.href ? (
            <Ir key={f.label} href={f.href} className="m-pref-row m-press">
              {inner}
            </Ir>
          ) : (
            <button
              key={f.label}
              type="button"
              className="m-pref-row m-press"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => pendiente(f.pendiente ?? f.label, f.texto)}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function TuDatos() {
  const p = usePrototipo();
  const vacio = p.vacio("tu");
  const [tema, setTema] = useState<"oscuro" | "claro" | "sistema">("oscuro");
  const [unidad, setUnidad] = useState<"kg" | "lb">("kg");
  const [ajuste, setAjuste] = useState(false);
  const [creditos, setCreditos] = useState(false);
  const [colores, setColores] = useState(false);
  const [acento, setAcento] = useState("naranja");
  const [faceId, setFaceId] = useState(true);
  return (
    <div className="m-screen m-profile">
      <Encabezado titulo="Tú" subtitulo="Tus datos" seccion="tu" />
      <div className="m-body m-stagger">
        <div className="m-profile-head">
          <span className="m-avatar m-profile-avatar" aria-hidden="true">
            DP
          </span>
          <h2 className="m-card-title" data-size="lg">
            {USUARIO.completo}
          </h2>
          <p className="m-sub">
            {USUARIO.objetivo} · {USUARIO.desde}
          </p>
        </div>

        <div className="m-grid-3">
          {[
            [vacio ? "0" : "3", "Entrenos"],
            [vacio ? "0" : "0", "Días de racha"],
            [
              vacio ? "—" : `−${Math.abs(PESO.cambio).toLocaleString("es-CR")}`,
              "kg en 4 sem",
            ],
          ].map(([v, l]) => (
            <div key={l} className="m-card m-profile-stat" data-size="sm">
              <span className="m-stat-value">{v}</span>
              <span className="m-stat-label">{l}</span>
            </div>
          ))}
        </div>

        <Grupo
          id="p-tu-datos"
          titulo="Datos y objetivo"
          filas={[
            {
              label: "Objetivo",
              value: USUARIO.objetivo,
              href: P.cuestionario,
            },
            {
              label: "Estatura",
              value: USUARIO.estatura,
              href: P.cuestionario,
            },
            {
              label: "Peso",
              value: vacio ? "—" : `${PESO.kg.toLocaleString("es-CR")} kg`,
              href: P.progreso,
            },
            {
              label: "% de grasa",
              value: vacio ? "—" : USUARIO.grasa,
              href: P.progreso,
            },
            {
              label: "Perfil del método",
              value: "Faltan 10 datos",
              texto:
                "Las preguntas del Método AMS que afinan tu plan: la pantalla actual, sin cambios.",
            },
          ]}
        />

        <section className="m-pref-group" aria-labelledby="p-tu-planes">
          <h2 id="p-tu-planes" className="m-eyebrow m-pref-title">
            Mis planes
          </h2>
          <Pista seccion="tu">
            <div className="m-pref-card">
              <Ir
                href={`${P.entrenar}?vista=rutinas`}
                className="m-pref-row m-press"
              >
                <span className="m-pref-label">Rutina</span>
                <span className="m-pref-value">
                  {vacio ? "Sin rutina" : RUTINA.nombre}
                </span>
                <ChevronRight
                  size={18}
                  className="m-chevron"
                  aria-hidden="true"
                />
              </Ir>
              <Ir
                href={`${P.nutricion}?vista=plan`}
                className="m-pref-row m-press"
              >
                <span className="m-pref-label">Plan de nutrición</span>
                <span className="m-pref-value">
                  {vacio ? "Sin plan" : "Método AMS"}
                </span>
                <ChevronRight
                  size={18}
                  className="m-chevron"
                  aria-hidden="true"
                />
              </Ir>
              <button
                type="button"
                className="m-pref-row m-press"
                style={{ width: "100%", textAlign: "left" }}
                onClick={() =>
                  p.pendiente(
                    "Dónde y con qué",
                    "Dónde entrenas y con qué equipo: la pantalla actual, sin cambios.",
                  )
                }
              >
                <span className="m-pref-label">Dónde y con qué</span>
                <span className="m-pref-value">Tu equipo</span>
                <ChevronRight
                  size={18}
                  className="m-chevron"
                  aria-hidden="true"
                />
              </button>
              <div className="m-pref-row">
                <span className="m-pref-label">
                  Ajuste automático por entreno
                  <small
                    className="m-list-row-sub"
                    style={{ display: "block" }}
                  >
                    Sube tu meta de comida los días que entrenas
                  </small>
                </span>
                <Switch
                  label="Ajuste automático por entreno"
                  checked={ajuste}
                  onCheckedChange={setAjuste}
                />
              </div>
            </div>
          </Pista>
        </section>

        <section className="m-pref-group" aria-labelledby="p-tu-aprender">
          <h2 id="p-tu-aprender" className="m-eyebrow m-pref-title">
            Aprender
          </h2>
          <div className="m-pref-card">
            <button
              type="button"
              className="m-pref-row m-press"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() =>
                p.pendiente(
                  "Academia",
                  "Lecciones cortas del porqué de tu plan: la pantalla actual, sin cambios.",
                )
              }
            >
              <span className="m-pref-label">Academia</span>
              <span className="m-pref-value">El porqué de tu plan</span>
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className="m-pref-row m-press"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() =>
                p.pendiente(
                  "Evidencia científica",
                  "La base científica: de dónde sale cada cifra. Pantalla actual, sin cambios.",
                )
              }
            >
              <span className="m-pref-label">Evidencia científica</span>
              <span className="m-pref-value">De dónde salen tus cifras</span>
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className="m-pref-row m-press"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => setCreditos(true)}
            >
              <span className="m-pref-label">Método AMS</span>
              <span className="m-pref-value">Créditos</span>
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </button>
          </div>
        </section>

        <section className="m-pref-group" aria-labelledby="p-tu-ajustes">
          <h2 id="p-tu-ajustes" className="m-eyebrow m-pref-title">
            Ajustes
          </h2>
          <div className="m-pref-card">
            <div className="m-pref-row">
              <span className="m-pref-label">Tema</span>
              <Segmented
                label="Tema"
                value={tema}
                onChange={setTema}
                options={[
                  { value: "oscuro", label: "Oscuro" },
                  { value: "claro", label: "Claro" },
                  { value: "sistema", label: "Sistema" },
                ]}
              />
            </div>
            <button
              type="button"
              className="m-pref-row m-press"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => setColores(true)}
            >
              <span className="m-pref-label">Color de acento</span>
              <span className="m-pref-value">
                {MOBILE_ACCENTS[acento as keyof typeof MOBILE_ACCENTS].label}
              </span>
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </button>
            <div className="m-pref-row">
              <span className="m-pref-label">Unidades</span>
              <Segmented
                label="Unidades"
                value={unidad}
                onChange={setUnidad}
                options={[
                  { value: "kg", label: "kg" },
                  { value: "lb", label: "lb" },
                ]}
              />
            </div>
            <button
              type="button"
              className="m-pref-row m-press"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => p.pendiente("Notificaciones")}
            >
              <span className="m-pref-label">Notificaciones</span>
              <span className="m-pref-value">Apagadas</span>
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </button>
          </div>
        </section>

        <Grupo
          id="p-tu-cuenta"
          titulo="Cuenta"
          filas={[
            { label: "Correo", value: USUARIO.correo, pendiente: "Correo" },
            {
              label: "Fotos de progreso",
              value: "Siempre privadas",
              href: `${P.progreso}?vista=fotos`,
            },
            {
              label: "Historial de cambios",
              value: "Qué cambió y por qué",
              pendiente: "Historial de cambios",
            },
          ]}
        />
        <div className="m-pref-card">
          <div className="m-pref-row">
            <span className="m-pref-label" style={{ flex: 1 }}>
              Entrar con Face ID o huella
              <small className="m-list-row-sub" style={{ display: "block" }}>
                {faceId ? "Activado en este teléfono" : "Apagado"}
              </small>
            </span>
            <Switch
              label="Entrar con Face ID o huella"
              checked={faceId}
              onCheckedChange={setFaceId}
            />
          </div>
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          style={{ height: 48 }}
          onClick={() =>
            p.pendiente(
              "Exportar mis datos",
              "Descarga todo lo tuyo en un archivo: el mismo botón de Perfil.",
            )
          }
        >
          <Download size={16} aria-hidden="true" />
          Exportar mis datos
        </button>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="danger"
          data-block=""
          style={{ height: 48 }}
          onClick={() => p.pendiente("Cerrar sesión")}
        >
          <LogOut size={16} aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>

      <Sheet
        open={colores}
        onOpenChange={setColores}
        title="Color de acento"
        description="Cambia el color de los botones y las barras."
      >
        <div
          className="m-swatches"
          role="radiogroup"
          aria-label="Color de acento"
        >
          {Object.entries(MOBILE_ACCENTS).map(([k, a]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={k === acento}
              aria-label={a.label}
              className="m-swatch m-press"
              style={{ background: a.fill }}
              onClick={() => {
                setAcento(k);
                setColores(false);
              }}
            />
          ))}
        </div>
      </Sheet>

      <Sheet open={creditos} onOpenChange={setCreditos} title="Método AMS">
        <p className="m-sheet-text">{METHOD_CREDITS}</p>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => setCreditos(false)}
        >
          Entendido
        </button>
      </Sheet>
    </div>
  );
}

export function PantallaTu() {
  return (
    <Seccion id="tu">
      <TuDatos />
    </Seccion>
  );
}
