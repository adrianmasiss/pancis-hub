"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import "./focus-card.css";

/**
 * Tarjeta de foco: sustituir y comparar se abren SIEMPRE aqui (criterio del
 * usuario, oct 2026). Centrada sobre la pantalla, con la superficie v11 y su
 * filo giratorio (`v11-card pc-live-edge`), y todo lo demas difuminado
 * detras. Es un dialogo modal de Radix: foco atrapado, Escape y clic fuera
 * cierran, y el lector anuncia titulo y descripcion.
 *
 * `layout="card"` es una sola tarjeta (sustituir). `layout="stage"` es un
 * escenario transparente para contenido que ya trae sus propias tarjetas,
 * como las dos de comparar: envolverlas en otra seria tarjeta dentro de
 * tarjeta.
 */
const FocusCard = DialogPrimitive.Root;
const FocusCardTrigger = DialogPrimitive.Trigger;
const FocusCardClose = DialogPrimitive.Close;

/* Escapes ya atendidos por una tarjeta, y los que una tarjeta de debajo
   rechazó por no ser suyos (ver FocusCardContent). */
const handled = new WeakSet<Event>();
const notMine = new WeakSet<Event>();

function FocusCardContent({
  className,
  children,
  layout = "card",
  onEscapeKeyDown,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  layout?: "card" | "stage";
}) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  /** Si el Escape nació dentro de ESTA tarjeta (y no en otra encima). */
  const isMine = (target: EventTarget | null) => {
    const content = contentRef.current;
    return !!content && target instanceof Node && content.contains(target);
  };
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="focus-card-overlay" />
      <DialogPrimitive.Content
        ref={contentRef}
        className={cn(
          "focus-card",
          layout === "card" && "v11-card pc-live-edge",
          className,
        )}
        data-layout={layout}
        {...props}
        /*
          Escape con una tarjeta encima de otra (D-E2E-06). Radix 1.1.15
          decide al RENDERIZAR qué capa es la más alta y solo entonces
          engancha o suelta su oyente de Escape en `document`. Recién abierta
          la de arriba hay un instante en que el oyente activo sigue siendo
          el de la de abajo: Escape cerraba la de abajo, y con ella la de
          arriba, que vive dentro.

          Dos piezas lo resuelven sin depender de ese instante:
          1. Una tarjeta ignora el Escape que nace fuera de ella. El foco está
             atrapado en la de arriba, así que el de debajo nunca se cierra
             por un Escape que no es suyo.
          2. Cada tarjeta atiende además el Escape que nace dentro de ella
             por `onKeyDown`, que no depende de los oyentes de Radix. Si
             Radix ya la cerró, el evento viene marcado y no se repite.
          Si el foco no está en ningún elemento (body), decide Radix.
        */
        onEscapeKeyDown={(event) => {
          if (event.target !== document.body && !isMine(event.target)) {
            notMine.add(event);
            event.preventDefault();
            return;
          }
          handled.add(event);
          onEscapeKeyDown?.(event);
        }}
        onKeyDown={(event) => {
          props.onKeyDown?.(event);
          const native = event.nativeEvent;
          if (event.key !== "Escape" || handled.has(native)) return;
          // Otro componente (un menú, un combo) ya usó este Escape.
          if (native.defaultPrevented && !notMine.has(native)) return;
          if (!isMine(event.target)) return;
          handled.add(native);
          onEscapeKeyDown?.(native);
          if (native.defaultPrevented && !notMine.has(native)) return;
          event.stopPropagation();
          closeRef.current?.click();
        }}
      >
        <div className="focus-card-scroll">{children}</div>
        <DialogPrimitive.Close ref={closeRef} className="focus-card-close">
          <XIcon size={16} aria-hidden="true" />
          <span className="sr-only">Cerrar</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function FocusCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("focus-card-header", className)} {...props} />;
}

function FocusCardTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn("focus-card-title", className)}
      {...props}
    />
  );
}

function FocusCardDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("focus-card-description", className)}
      {...props}
    />
  );
}

export {
  FocusCard,
  FocusCardTrigger,
  FocusCardClose,
  FocusCardContent,
  FocusCardHeader,
  FocusCardTitle,
  FocusCardDescription,
};
