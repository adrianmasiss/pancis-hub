import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { MethodUpdate } from "@/features/method/lib/method-update";

/**
 * «Hay una actualización del método» (especificación §2): qué reglas de este
 * plan cambiaron, con el antes y el después, y el camino para recalcular. El
 * recálculo no aplica nada solo: lleva a la propuesta con antes/después y
 * espera la confirmación.
 */
export function MethodUpdateNotice({
  update,
  href,
  phone,
}: {
  update: MethodUpdate;
  href: string;
  phone: boolean;
}) {
  const what = update.plan === "dieta" ? "tu plan de comida" : "tu rutina";
  const body = (
    <>
      <p
        className={
          phone ? "m-sub" : "text-muted-foreground text-[14px] leading-relaxed"
        }
      >
        {update.from
          ? `${capital(what)} se armó con la versión ${update.from} del método; la vigente es la ${update.to}. Cambió lo siguiente:`
          : `${capital(what)} se armó antes de que la app guardara la versión del método (vigente: ${update.to}). Recalcúlalo para asegurarte de que sigue las reglas de hoy.`}
      </p>
      {update.changes.length > 0 ? (
        <ul
          className="flex flex-col gap-1.5 text-[13px]"
          data-testid="cambios-metodo"
        >
          {update.changes.map((c) => (
            <li key={c.key} className="flex flex-col">
              <span className="font-medium">{c.label}</span>
              <span className="text-muted-foreground">
                Antes: {c.before} → Ahora: {c.after}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <Link
        href={href}
        className={
          phone
            ? "m-btn m-press"
            : "bg-foreground text-background inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium"
        }
        data-variant={phone ? "primary" : undefined}
      >
        <RefreshCw size={14} aria-hidden="true" />
        Recalcular y ver el antes y el después
      </Link>
    </>
  );
  return (
    <section
      role="status"
      aria-label="Hay una actualización del método"
      data-testid="aviso-actualizacion-metodo"
      className={
        phone
          ? "m-card m-stack"
          : "surface-card border-caution/40 flex flex-col gap-3 rounded-2xl border px-6 py-5"
      }
      style={phone ? { gap: 10 } : undefined}
    >
      <p className={phone ? "m-card-title" : "text-[16px] font-semibold"}>
        Hay una actualización del método
      </p>
      {body}
    </section>
  );
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
