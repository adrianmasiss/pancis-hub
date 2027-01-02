"use client";

import Link from "next/link";
import { Suspense, ViewTransition, useState, type CSSProperties } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  CloudCheck,
  Dumbbell,
  FlaskConical,
  Home,
  TrendingUp,
  UserRound,
  Utensils,
  WifiOff,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { manrope, saira } from "@/mobile/fonts";
import { accentVars } from "@/mobile/accent";
import { MOBILE_PORTAL_ID } from "@/mobile/routes";
import { markNav } from "@/mobile/nav-direction";
import { NavTracker } from "@/mobile/ui/back-button";
import { Haptic } from "@/mobile/ui/haptic";
import { EstadoPrototipo, usePrototipo } from "./estado";
import { HojasGlobales } from "./hojas";
import { PanelPrueba } from "./panel";
import { Movimiento } from "./movimiento";
import { Inclinar } from "./acabados";
import { P } from "./rutas";
import "@/mobile/mobile.css";
import "@/mobile/screens/training/guide.css";
import "./prototipo.css";
import "./pieles.css";
import "./movimiento.css";
import "./acabados.css";

/** La barra nueva: Hoy · Entrenar · Nutrición · Progreso · Tú. */
const NAV = [
  { href: P.hoy, label: "Hoy", icon: Home },
  { href: P.entrenar, label: "Entrenar", icon: Dumbbell },
  { href: P.nutricion, label: "Nutrición", icon: Utensils },
  { href: P.progreso, label: "Progreso", icon: TrendingUp },
  { href: P.tu, label: "Tú", icon: UserRound },
] as const;

function activa(pathname: string, href: string) {
  if (href === P.hoy) return pathname === P.hoy;
  // La sesión cuenta como Entrenar.
  if (href === P.entrenar && pathname === P.sesion) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** La misma cápsula de vidrio de la app (glass-tab-bar.tsx), con la barra nueva. */
function Barra() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const current = NAV.findIndex(({ href }) => activa(pathname, href));
  const [tapped, setTapped] = useState<{ from: string; index: number } | null>(
    null,
  );
  const index = tapped && tapped.from === pathname ? tapped.index : current;

  return (
    <div className="m-tabbar-wrap">
      <nav aria-label="Principal" className="m-tabbar">
        <motion.span
          className="m-tabbar-pill"
          aria-hidden="true"
          initial={false}
          animate={{
            x: `${Math.max(0, index) * 100}%`,
            opacity: index < 0 ? 0 : 1,
          }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  x: { type: "spring", bounce: 0.18, duration: 0.5 },
                  opacity: { duration: 0.2 },
                }
          }
        />
        {NAV.map(({ href, label, icon: Icon }, i) => {
          const on = i === index;
          return (
            <Link
              key={href}
              href={href}
              aria-current={i === current ? "page" : undefined}
              data-active={on ? "" : undefined}
              onClick={() => {
                markNav("tab");
                triggerHaptic("selection");
                if (i !== current) setTapped({ from: pathname, index: i });
              }}
              className="m-tabbar-item"
            >
              <Haptic />
              <motion.span
                className="m-tabbar-icon"
                aria-hidden="true"
                initial={false}
                animate={{ scale: on ? 1.08 : 1 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", bounce: 0.35, duration: 0.45 }
                }
              >
                <Icon size={20} strokeWidth={2} />
              </motion.span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** «Sin conexión · 2 por enviar», fijo sobre la barra; luego «Todo enviado». */
function AvisoConexion() {
  const { sinConexion, porEnviar, enviado } = usePrototipo();
  if (!sinConexion && !enviado) return null;
  return (
    <div
      className="p-aviso"
      role="status"
      aria-live="polite"
      data-tone={sinConexion ? "offline" : "ok"}
    >
      {sinConexion ? (
        <>
          <WifiOff size={16} aria-hidden="true" />
          <span>
            <strong>Sin conexión</strong>
            {porEnviar > 0 && (
              <>
                {" · "}
                <span className="m-num">{porEnviar}</span> por enviar
              </>
            )}
          </span>
        </>
      ) : (
        <>
          <CloudCheck size={16} aria-hidden="true" />
          <span>
            <strong>Todo enviado</strong>
          </span>
        </>
      )}
    </div>
  );
}

function BotonPanel({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="p-panel-btn m-press"
      aria-label="Panel de prueba del prototipo"
      onClick={onOpen}
    >
      <FlaskConical size={16} aria-hidden="true" />
    </button>
  );
}

function Interior({ children }: { children: React.ReactNode }) {
  const { piel, mov, lento, acabados } = usePrototipo();
  const pathname = usePathname();
  const router = useRouter();
  const [panel, setPanel] = useState(false);
  return (
    <div
      className={`m-app ${manrope.variable} ${saira.variable}`}
      data-accent="naranja"
      data-piel={piel === "actual" ? undefined : piel}
      data-mov={mov === "actual" ? undefined : mov}
      {...Object.fromEntries(
        Object.entries(acabados)
          .filter(([, v]) => v !== "elegido")
          .map(([k, v]) => [`data-ac-${k}`, v]),
      )}
      style={accentVars("naranja") as CSSProperties}
    >
      <main id="contenido">
        <ViewTransition
          key={pathname}
          enter="m-page"
          exit="m-page"
          default="none"
        >
          {children}
        </ViewTransition>
      </main>
      <AvisoConexion />
      <Barra />
      <BotonPanel onOpen={() => setPanel(true)} />
      <PanelPrueba
        open={panel}
        onOpenChange={setPanel}
        onIr={(href) => {
          setPanel(false);
          markNav("forward");
          router.push(href);
        }}
      />
      <HojasGlobales />
      <Movimiento mov={mov} lento={Number(lento)} />
      <Inclinar />
      <Suspense fallback={null}>
        <NavTracker />
      </Suspense>
      <div id={MOBILE_PORTAL_ID} />
    </div>
  );
}

/** Armazón del prototipo: el de la app (mobile-shell.tsx) sin sesión ni base. */
export function ArmazonPrototipo({ children }: { children: React.ReactNode }) {
  return (
    <EstadoPrototipo>
      <Interior>{children}</Interior>
    </EstadoPrototipo>
  );
}
