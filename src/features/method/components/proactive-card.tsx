"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { dismissProactive } from "@/features/method/proactive-actions";
import type { ProactiveMessage } from "@/features/method/lib/proactive";

/**
 * El aviso del día del coach (Guía §14.5). Sirve en el teléfono y en la
 * computadora: toma el color del texto que lo rodea.
 */
export function ProactiveCard({ message }: { message: ProactiveMessage }) {
  const [hidden, setHidden] = useState(false);
  const [pending, start] = useTransition();
  if (hidden) return null;
  const close = (off: boolean) =>
    start(async () => {
      const r = await dismissProactive({ off });
      if ("error" in r) toast.error(r.error);
      else {
        setHidden(true);
        if (off)
          toast.success(
            "Listo. Los vuelves a encender en el perfil del método.",
          );
      }
    });
  return (
    <section className="pa" aria-label="Aviso del coach">
      <p className="pa-eyebrow">Tu coach · Método AMS</p>
      <h2 className="pa-title">{message.title}</h2>
      <p className="pa-text">{message.text}</p>
      <div className="pa-actions">
        {message.action && (
          <Link href={message.action.href} className="pa-btn" data-primary="">
            {message.action.label}
          </Link>
        )}
        <button
          type="button"
          className="pa-btn"
          disabled={pending}
          onClick={() => close(false)}
        >
          Entendido
        </button>
        <button
          type="button"
          className="pa-link"
          disabled={pending}
          onClick={() => close(true)}
        >
          No mostrar avisos
        </button>
      </div>
    </section>
  );
}
