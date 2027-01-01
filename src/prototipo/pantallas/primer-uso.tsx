"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  AtSign,
  Check,
  ChevronLeft,
  Dumbbell,
  Mail,
  TrendingUp,
  User,
  Utensils,
} from "lucide-react";
import { ActionButton } from "@/components/ui/action";
import { IconField } from "@/features/auth/components/icon-field";
import { LoginStage } from "@/features/auth/components/login-stage";
import { PasswordField } from "@/features/auth/components/password-field";
import { SocialAuthRow } from "@/features/auth/components/social-auth-row";
import { registerSchema, type RegisterInput } from "@/features/auth/schemas";
import { messages } from "@/i18n/es-419";
import { markNav } from "@/mobile/nav-direction";
import { Stepper } from "@/mobile/ui/controls";
import { Bar, Ring } from "@/mobile/ui/display";
import { Haptic } from "@/mobile/ui/haptic";
import { PESO, PESOS } from "../datos";
import cuerpo from "../img/cuerpo.png";
import { Bisel } from "../piezas";
import { usePrototipo } from "../estado";
import { P } from "../rutas";
import { Ir } from "../ui";

function useIr() {
  const router = useRouter();
  return (href: string, dir: "forward" | "back" = "forward") => {
    markNav(dir);
    router.push(href);
  };
}

/**
 * Registro: el de la app, igual (los mismos campos, la misma validación y el
 * mismo escenario con la foto). Solo cambia la letra: la de toda la app. No
 * crea ninguna cuenta; al enviarlo sigue el recorrido.
 */
export function PantallaRegistro() {
  const ir = useIr();
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: "",
      username: "",
      email: "",
      password: "",
      passwordConfirm: "",
    },
  });
  const t = messages.auth;
  return (
    <div className="p-registro" data-m-fullscreen="">
      <LoginStage>
        <div className="auth-reference-form flex flex-col items-center gap-6">
          <div
            className="auth-step w-full"
            style={{ "--step": 0 } as React.CSSProperties}
          >
            <h1 className="page-display text-balance">{t.register.title}</h1>
          </div>
          <form
            onSubmit={form.handleSubmit(() => ir(P.recorrido))}
            className="auth-step flex w-full flex-col gap-4"
            style={{ "--step": 1 } as React.CSSProperties}
            noValidate
          >
            <IconField
              icon={User}
              label={t.fields.displayName}
              autoComplete="name"
              placeholder={t.fields.displayName}
              error={form.formState.errors.displayName?.message}
              {...form.register("displayName")}
            />
            <IconField
              icon={AtSign}
              label={t.fields.username}
              autoComplete="username"
              spellCheck={false}
              autoCapitalize="none"
              placeholder={t.fields.usernamePlaceholder}
              error={form.formState.errors.username?.message}
              hint={t.fields.usernameHint}
              {...form.register("username")}
            />
            <IconField
              icon={Mail}
              label={t.fields.email}
              type="email"
              autoComplete="email"
              placeholder={t.fields.emailPlaceholder}
              error={form.formState.errors.email?.message}
              {...form.register("email")}
            />
            <PasswordField
              label={t.fields.password}
              autoComplete="new-password"
              placeholder={t.fields.passwordPlaceholder}
              error={form.formState.errors.password?.message}
              {...form.register("password")}
            />
            <PasswordField
              label={t.fields.passwordConfirm}
              autoComplete="new-password"
              placeholder={t.fields.passwordConfirm}
              error={form.formState.errors.passwordConfirm?.message}
              {...form.register("passwordConfirm")}
            />
            <ActionButton family="add" className="w-full" type="submit">
              {t.register.submit}
            </ActionButton>
          </form>
          <p
            className="auth-step auth-account-link flex flex-wrap items-center justify-center gap-2 text-sm"
            style={{ "--step": 2 } as React.CSSProperties}
          >
            <span className="text-muted-foreground">
              {t.register.hasAccount}
            </span>
            <Ir
              href={P.hoy}
              className="text-foreground hover:text-primary font-semibold transition-colors"
            >
              {t.register.loginLink}
            </Ir>
          </p>
          <div
            className="auth-step flex w-full flex-col items-center gap-4"
            style={{ "--step": 3 } as React.CSSProperties}
          >
            <SocialAuthRow />
          </div>
        </div>
      </LoginStage>
    </div>
  );
}

const TOUR = [
  {
    icon: Dumbbell,
    titulo: "Entrena lo que toca hoy",
    texto:
      "Tu rutina te dice qué día sigue. Registras cada serie con un toque, aunque no haya señal.",
  },
  {
    icon: Utensils,
    titulo: "Come según tu plan",
    texto:
      "Tu plan de comidas con horarios. Marcas cada comida al comerla y ves lo que te queda.",
  },
  {
    icon: TrendingUp,
    titulo: "Mira si vas bien",
    texto:
      "Tu peso en tendencia, no día a día. Cada semana el plan se ajusta si hace falta.",
  },
];

/** Recorrido de 3 pantallas, que se puede saltar; el diseño sale del panel. */
export function PantallaRecorrido() {
  const { disenos } = usePrototipo();
  if (disenos.primeruso === "a") return <RecorridoHistorias />;
  if (disenos.primeruso === "b") return <RecorridoPrevia />;
  return <RecorridoActual />;
}

/** Historias: barras arriba, la foto de la app de fondo, avanza sola. */
function RecorridoHistorias() {
  const ir = useIr();
  const [i, setI] = useState(0);
  const s = TOUR[i]!;
  const ultimo = i === TOUR.length - 1;
  useEffect(() => {
    if (ultimo) return;
    const t = window.setTimeout(() => setI((x) => x + 1), 6000);
    return () => window.clearTimeout(t);
  }, [i, ultimo]);
  return (
    <div className="p-historia" data-m-fullscreen="">
      <div className="p-historia-fondo" aria-hidden="true" />
      <div
        className="p-historia-barras"
        role="img"
        aria-label={`Pantalla ${i + 1} de ${TOUR.length}`}
      >
        {TOUR.map((t, j) => (
          <i
            key={`${t.titulo}-${j === i ? i : "x"}`}
            data-hecho={j < i ? "" : undefined}
            data-on={j === i && !ultimo ? "" : undefined}
            style={
              j === i && ultimo ? { background: "var(--m-text)" } : undefined
            }
          />
        ))}
      </div>
      <div className="p-historia-toque">
        <button
          type="button"
          aria-label="Anterior"
          onClick={() => setI(Math.max(0, i - 1))}
        />
        <button
          type="button"
          aria-label="Siguiente"
          onClick={() => (ultimo ? undefined : setI(i + 1))}
        />
      </div>
      <header
        className="m-step-head"
        style={{
          justifyContent: "flex-end",
          position: "relative",
          paddingTop: 8,
        }}
      >
        <button
          type="button"
          className="m-link"
          onClick={() => ir(P.cuestionario)}
        >
          Saltar
        </button>
      </header>
      <div className="p-historia-pieza" key={`pieza-${i}`} aria-hidden="true">
        <div className="p-previa-bandeja">
          <PiezaPrevia i={i} />
        </div>
      </div>
      <div className="p-historia-cuerpo p-aparece" key={i}>
        <span className="m-eyebrow" data-tone="accent">
          {i + 1} de {TOUR.length}
        </span>
        <h1 className="m-title">{s.titulo}</h1>
        <p className="m-sheet-text" style={{ color: "var(--m-text-soft)" }}>
          {s.texto}
        </p>
      </div>
      <div
        className="m-step-foot"
        style={{ position: "relative", background: "none" }}
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          onClick={() => (ultimo ? ir(P.cuestionario) : setI(i + 1))}
        >
          <Haptic />
          {ultimo ? "Crear mi perfil" : "Siguiente"}
        </button>
      </div>
    </div>
  );
}

/** La pieza real de la app que enseña cada pantalla del recorrido. */
function PiezaPrevia({ i }: { i: number }) {
  if (i === 0)
    return (
      <Bisel glow>
        <div className="m-row" style={{ gap: 12, alignItems: "center" }}>
          <div className="m-stack" style={{ gap: 6, flex: 1 }}>
            <span className="m-eyebrow" data-tone="accent">
              Hoy · Día 1
            </span>
            <span className="m-card-title">Día A</span>
            <span className="m-sub m-num">3 ejercicios · ~26 min</span>
            <span
              className="m-btn m-press"
              data-variant="primary"
              aria-hidden="true"
              style={{ height: 40, marginTop: 6 }}
            >
              Empezar
            </span>
          </div>
          <Image src={cuerpo} alt="" className="p-previa-img" priority />
        </div>
      </Bisel>
    );
  if (i === 1)
    return (
      <Bisel>
        <div className="m-row" style={{ gap: 16, alignItems: "center" }}>
          <Ring value={0.25} size={96} stroke={7} label="Calorías de hoy">
            <span className="p-cardio-num">
              1.567
              <br />
              <small>kcal</small>
            </span>
          </Ring>
          <div className="m-stack" style={{ gap: 10, flex: 1 }}>
            {[
              { l: "Proteína", v: 0.3, c: "var(--m-protein)" },
              { l: "Carbohidratos", v: 0.22, c: "var(--m-carbs)" },
              { l: "Grasas", v: 0.26, c: "var(--m-fat)" },
            ].map((m) => (
              <div key={m.l} className="m-stack" style={{ gap: 4 }}>
                <span className="m-list-row-sub">{m.l}</span>
                <Bar value={m.v} color={m.c} />
              </div>
            ))}
          </div>
        </div>
        <div
          className="p-comp-lado"
          style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
        >
          <Check
            size={16}
            aria-hidden="true"
            style={{ color: "var(--m-accent-line)" }}
          />
          <span className="m-list-row-title">07:00 · Pinto con huevo</span>
        </div>
      </Bisel>
    );
  const max = Math.max(...PESOS);
  const min = Math.min(...PESOS);
  const pts = PESOS.map(
    (v, j) =>
      `${(j / (PESOS.length - 1)) * 280},${8 + ((max - v) / (max - min)) * 84}`,
  ).join(" ");
  return (
    <Bisel>
      <span className="m-eyebrow">Peso · tendencia</span>
      <span className="p-estante-dato">
        {PESO.kg.toLocaleString("es-CR")}
        <small>kg</small>
      </span>
      <svg viewBox="0 0 280 100" width="100%" height="100" aria-hidden="true">
        <polyline
          points={pts}
          fill="none"
          stroke="var(--m-accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="m-sub m-num" style={{ color: "var(--m-good-text)" }}>
        {PESO.cambio.toLocaleString("es-CR")} kg {PESO.lapso} · vas bien
      </span>
    </Bisel>
  );
}

/** Vista previa: cada pantalla enseña una pieza real de la app. */
function RecorridoPrevia() {
  const ir = useIr();
  const [i, setI] = useState(0);
  const s = TOUR[i]!;
  const ultimo = i === TOUR.length - 1;
  return (
    <div className="m-screen m-form" data-m-fullscreen="">
      <header className="m-step-head" style={{ justifyContent: "flex-end" }}>
        <button
          type="button"
          className="m-link"
          onClick={() => ir(P.cuestionario)}
        >
          Saltar
        </button>
      </header>
      <div className="p-previa" key={i}>
        <div className="p-previa-bandeja">
          <PiezaPrevia i={i} />
        </div>
        <div className="m-stack p-aparece" style={{ gap: 8 }}>
          <h1 className="m-title">{s.titulo}</h1>
          <p className="m-sheet-text">{s.texto}</p>
        </div>
        <div
          className="p-dots"
          role="img"
          aria-label={`Pantalla ${i + 1} de ${TOUR.length}`}
          style={{ justifyContent: "flex-start" }}
        >
          {TOUR.map((t, j) => (
            <i key={t.titulo} data-on={j === i ? "" : undefined} />
          ))}
        </div>
      </div>
      <div className="m-step-foot">
        {i > 0 && (
          <button
            type="button"
            className="m-btn m-press"
            style={{ flex: "none", height: 52 }}
            onClick={() => setI(i - 1)}
            aria-label="Anterior"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          onClick={() => (ultimo ? ir(P.cuestionario) : setI(i + 1))}
        >
          <Haptic />
          {ultimo ? "Crear mi perfil" : "Siguiente"}
        </button>
      </div>
    </div>
  );
}

function RecorridoActual() {
  const ir = useIr();
  const [i, setI] = useState(0);
  const s = TOUR[i]!;
  const Icon = s.icon;
  return (
    <div className="m-screen m-form" data-m-fullscreen="">
      <header className="m-step-head" style={{ justifyContent: "flex-end" }}>
        <button
          type="button"
          className="m-link"
          onClick={() => ir(P.cuestionario)}
        >
          Saltar
        </button>
      </header>
      <div className="p-tour" key={i}>
        <div className="p-tour-art" aria-hidden="true">
          <Icon size={72} strokeWidth={1.5} />
        </div>
        <h1 className="m-title">{s.titulo}</h1>
        <p className="m-sheet-text">{s.texto}</p>
        <div
          className="p-dots"
          role="img"
          aria-label={`Pantalla ${i + 1} de ${TOUR.length}`}
        >
          {TOUR.map((t, j) => (
            <i key={t.titulo} data-on={j === i ? "" : undefined} />
          ))}
        </div>
      </div>
      <div className="m-step-foot">
        {i > 0 && (
          <button
            type="button"
            className="m-btn m-press"
            style={{ flex: "none", height: 52 }}
            onClick={() => setI(i - 1)}
            aria-label="Anterior"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          onClick={() =>
            i < TOUR.length - 1 ? setI(i + 1) : ir(P.cuestionario)
          }
        >
          <Haptic />
          {i < TOUR.length - 1 ? "Siguiente" : "Crear mi perfil"}
        </button>
      </div>
    </div>
  );
}

type Paso = { titulo: string; ayuda: string };
const PASOS: Paso[] = [
  { titulo: "Sobre ti", ayuda: "Para calcular tu gasto de energía." },
  { titulo: "Tu cuerpo", ayuda: "Empieza con valores comunes; ajústalos." },
  { titulo: "Tu objetivo", ayuda: "Puedes cambiarlo cuando quieras." },
  { titulo: "Tu entreno", ayuda: "Para armar tu rutina." },
  { titulo: "Tu comida", ayuda: "Para tu plan de comidas." },
  { titulo: "Tu salud", ayuda: "Si algo aplica, el plan lo toma en cuenta." },
];

function Opciones({
  valor,
  opciones,
  onChange,
  label,
}: {
  valor: string;
  opciones: string[];
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="m-stack" role="group" aria-label={label}>
      {opciones.map((o, i) => (
        <button
          key={o}
          type="button"
          className="m-choice m-press"
          aria-pressed={valor === o}
          style={{ minHeight: 56, justifyContent: "center" }}
          onClick={() => onChange(o)}
        >
          <span className="m-list-row-title">
            {o}
            {i === 0 && label === "Objetivo" && (
              <span className="m-sub"> · el más común</span>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Cuestionario: 6 pasos cortos, con valores por defecto y guardado a medias. */
export function PantallaCuestionario() {
  const ir = useIr();
  const p = usePrototipo();
  const paso = Math.min(6, Math.max(1, p.cuestionario.paso));
  const r = p.cuestionario.respuestas;
  const set = (k: string, v: string) =>
    p.set((d) => ({
      cuestionario: {
        ...d.cuestionario,
        respuestas: { ...d.cuestionario.respuestas, [k]: v },
      },
    }));
  const irPaso = (n: number) =>
    p.set((d) => ({ cuestionario: { ...d.cuestionario, paso: n } }));
  const val = (k: string, def: string) => r[k] ?? def;
  const num = (k: string, def: number) => Number(r[k] ?? def);
  const info = PASOS[paso - 1]!;
  const minutos = Math.max(1, Math.round(((6 - paso + 1) / 6) * 2));
  return (
    <div className="m-screen m-form" data-m-fullscreen="">
      <header className="m-step-head">
        <button
          type="button"
          className="m-icon-btn m-press"
          aria-label={paso > 1 ? "Paso anterior" : "Volver"}
          onClick={() =>
            paso > 1 ? irPaso(paso - 1) : ir(P.recorrido, "back")
          }
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="m-sub m-num">
            Paso {paso} de 6 · {minutos} min
          </div>
          <div
            className="m-progress"
            role="progressbar"
            aria-label="Avance del cuestionario"
            aria-valuemin={1}
            aria-valuemax={6}
            aria-valuenow={paso}
          >
            <div style={{ width: `${(paso / 6) * 100}%` }} />
          </div>
        </div>
      </header>
      <div className="m-body m-stagger" key={paso}>
        <div>
          <h1 className="m-form-title">{info.titulo}</h1>
          <p className="m-sub">
            {info.ayuda} Se guarda solo; puedes salir y seguir después.
          </p>
        </div>
        {paso === 1 && (
          <>
            <label className="m-field">
              <span>Fecha de nacimiento</span>
              <input
                className="m-input"
                type="date"
                value={val("nac", "1995-06-15")}
                onChange={(e) => set("nac", e.target.value)}
              />
            </label>
            <Opciones
              label="Sexo"
              valor={val("sexo", "Hombre")}
              opciones={["Hombre", "Mujer"]}
              onChange={(v) => set("sexo", v)}
            />
          </>
        )}
        {paso === 2 && (
          <div className="m-stack" style={{ alignItems: "center", gap: 16 }}>
            <span className="m-list-row-sub">Estatura</span>
            <Stepper
              label="Estatura"
              value={num("cm", 170)}
              step={1}
              min={120}
              max={220}
              unit="cm"
              onChange={(v) => set("cm", String(v))}
            />
            <span className="m-list-row-sub">Peso</span>
            <Stepper
              label="Peso"
              value={num("kg", 70)}
              step={0.5}
              min={35}
              max={250}
              unit="kg"
              onChange={(v) => set("kg", String(v))}
            />
            <p className="m-sub">
              Si un valor parece fuera de rango, te lo avisamos antes de seguir.
            </p>
          </div>
        )}
        {paso === 3 && (
          <Opciones
            label="Objetivo"
            valor={val("obj", "Recomposición corporal")}
            opciones={[
              "Recomposición corporal",
              "Perder grasa",
              "Ganar músculo",
            ]}
            onChange={(v) => set("obj", v)}
          />
        )}
        {paso === 4 && (
          <>
            <div className="m-stack" style={{ alignItems: "center" }}>
              <span className="m-list-row-sub">Días por semana</span>
              <Stepper
                label="Días por semana"
                value={num("dias", 3)}
                step={1}
                min={1}
                max={7}
                unit="días"
                onChange={(v) => set("dias", String(v))}
              />
            </div>
            <Opciones
              label="Dónde entrenas"
              valor={val("donde", "Gimnasio")}
              opciones={["Gimnasio", "Casa con equipo", "Casa sin equipo"]}
              onChange={(v) => set("donde", v)}
            />
          </>
        )}
        {paso === 5 && (
          <>
            <Opciones
              label="Cómo comes"
              valor={val("dieta", "Como de todo")}
              opciones={["Como de todo", "Vegetariano", "Vegano"]}
              onChange={(v) => set("dieta", v)}
            />
            <label className="m-field">
              <span>
                Alergias o alimentos que no comes{" "}
                <small className="m-field-optional"> · opcional</small>
              </span>
              <input
                className="m-input"
                value={val("alergias", "")}
                onChange={(e) => set("alergias", e.target.value)}
              />
            </label>
          </>
        )}
        {paso === 6 && (
          <div className="m-pref-card">
            {[
              "Diabetes",
              "Presión alta",
              "Embarazo o lactancia",
              "Lesión que limite el entreno",
              "Trastorno de la conducta alimentaria",
            ].map((q) => (
              <div key={q} className="m-pref-row">
                <span className="m-pref-label">{q}</span>
                <div
                  className="m-row"
                  style={{ gap: 6 }}
                  role="group"
                  aria-label={q}
                >
                  {["No", "Sí"].map((o) => (
                    <button
                      key={o}
                      type="button"
                      className="m-chip-toggle m-press"
                      aria-pressed={val(q, "No") === o}
                      style={{ height: 44, minWidth: 52 }}
                      onClick={() => set(q, o)}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="m-step-foot">
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          onClick={() => {
            if (paso < 6) irPaso(paso + 1);
            else {
              p.marcarPaso("perfil");
              irPaso(1);
              ir(P.bienvenida);
            }
          }}
        >
          <Haptic />
          {paso < 6 ? "Siguiente" : "Terminar"}
        </button>
      </div>
    </div>
  );
}

const CAMINOS = [
  {
    id: "ams",
    titulo: "Crear mi plan con el Método AMS",
    texto: "Rutina y plan de comidas hechos para ti, en 2 minutos.",
    href: P.hoy,
    recomendado: true,
  },
  {
    id: "coach",
    titulo: "Ya tengo coach o nutricionista",
    texto: "Importa su rutina o sube su plan.",
    href: `${P.entrenar}?vista=rutinas`,
    recomendado: false,
  },
  {
    id: "explorar",
    titulo: "Solo quiero mirar",
    texto: "Entra a Hoy y empieza cuando quieras.",
    href: P.hoy,
    recomendado: false,
  },
];

/** Bienvenida con una opción recomendada (Hick, Von Restorff). */
export function PantallaBienvenida() {
  const ir = useIr();
  const p = usePrototipo();
  const [elegido, setElegido] = useState("ams");
  const c = CAMINOS.find((x) => x.id === elegido)!;
  const empezar = () => {
    p.set({ pistas: [] });
    if (c.id === "ams")
      p.pendiente(
        "Crear mi plan con el Método AMS",
        "El cuestionario corto de rutina y dieta, sin cambios. Al terminarlo llegas a Hoy con «Primeros pasos» y las pistas de cada sección.",
      );
    ir(c.href);
  };
  const v = p.disenos.primeruso;
  if (v !== "actual")
    return (
      <div
        className={v === "a" ? "p-historia" : "m-screen m-form"}
        data-m-fullscreen=""
      >
        {v === "a" && <div className="p-historia-fondo" aria-hidden="true" />}
        <header className="m-step-head" style={{ position: "relative" }} />
        <div
          className="m-body m-stagger"
          style={{ position: "relative", marginTop: v === "a" ? "auto" : 0 }}
        >
          <div className="m-stack" style={{ gap: 6 }}>
            <span className="m-eyebrow" data-tone="accent">
              Tu perfil está listo
            </span>
            <h1 className="m-title" style={{ fontSize: 32 }}>
              ¿Por dónde empiezas?
            </h1>
          </div>
          <div className="m-stack" role="group" aria-label="Por dónde empezar">
            {CAMINOS.map((x, j) => (
              <button
                key={x.id}
                type="button"
                className="p-bezel p-camino m-press"
                data-glow={x.recomendado ? "" : undefined}
                aria-pressed={elegido === x.id}
                onClick={() => setElegido(x.id)}
              >
                <span className="p-bezel-core" style={{ gap: 4 }}>
                  <span
                    className="m-row"
                    style={{ justifyContent: "space-between" }}
                  >
                    {v === "b" ? (
                      <span className="p-camino-num">0{j + 1}</span>
                    ) : (
                      <span />
                    )}
                    {x.recomendado && (
                      <span className="m-tag" data-tone="accent">
                        Recomendado
                      </span>
                    )}
                  </span>
                  <span
                    className="m-list-row-title"
                    style={{ whiteSpace: "normal" }}
                  >
                    {x.titulo}
                  </span>
                  <span className="m-sub">{x.texto}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div
          className="m-step-foot"
          style={v === "a" ? { position: "relative" } : undefined}
        >
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            onClick={empezar}
          >
            <Haptic />
            Empezar
            <span
              className="p-isla-end"
              aria-hidden="true"
              style={{
                width: 32,
                height: 32,
                background: "rgb(0 0 0 / 0.12)",
                color: "inherit",
              }}
            >
              <ArrowRight size={16} />
            </span>
          </button>
        </div>
      </div>
    );
  return (
    <div className="m-screen m-form" data-m-fullscreen="">
      <header className="m-step-head" />
      <div className="m-body m-stagger">
        <div>
          <span className="m-sheet-icon" data-tone="accent" aria-hidden="true">
            <Check size={24} />
          </span>
          <h1 className="m-form-title" style={{ marginTop: 12 }}>
            Listo, ya te conocemos
          </h1>
          <p className="m-sub">¿Por dónde empiezas?</p>
        </div>
        <div className="m-stack" role="group" aria-label="Por dónde empezar">
          {CAMINOS.map((x) => (
            <button
              key={x.id}
              type="button"
              className={[
                "m-choice",
                "m-press",
                x.recomendado ? "p-recomendada" : "",
              ]
                .join(" ")
                .trim()}
              aria-pressed={elegido === x.id}
              onClick={() => setElegido(x.id)}
            >
              {x.recomendado && (
                <span
                  className="m-tag"
                  data-tone="accent"
                  style={{ alignSelf: "flex-start", marginBottom: 6 }}
                >
                  Recomendado
                </span>
              )}
              <span
                className="m-list-row-title"
                style={{ whiteSpace: "normal" }}
              >
                {x.titulo}
              </span>
              <span className="m-sub">{x.texto}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="m-step-foot">
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          onClick={() => {
            p.set({ pistas: [] });
            if (c.id === "ams")
              p.pendiente(
                "Crear mi plan con el Método AMS",
                "El cuestionario corto de rutina y dieta, sin cambios. Al terminarlo llegas a Hoy con «Primeros pasos» y las pistas de cada sección.",
              );
            ir(c.href);
          }}
        >
          <Haptic />
          Empezar
        </button>
      </div>
    </div>
  );
}
