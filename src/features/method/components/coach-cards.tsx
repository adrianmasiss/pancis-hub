"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { writeCoachCards } from "@/features/method/coach-cards-actions";
import type { CoachCardsView } from "@/features/method/coach-cards";

/**
 * «Cómo vas» (especificación §7.2): hasta 3 tarjetas por reglas, como una
 * lista dentro de un solo panel. Las cifras salen del código; si el texto
 * todavía es el del código, al abrir se le pide al modelo rápido que lo
 * redacte (una vez al día por cada cambio de datos) y se cambia en su sitio.
 * Sirve en el teléfono y en la computadora: toma el color que lo rodea.
 */
export function CoachCards({ view }: { view: CoachCardsView }) {
  const [cards, setCards] = useState(view.cards);

  useEffect(() => {
    if (!view.needsWriting) return;
    let alive = true;
    void writeCoachCards()
      .then((r) => {
        if (!alive || "error" in r) return;
        setCards((now) =>
          now.map((c) => {
            const w = r.cards.find((x) => x.id === c.id);
            return w ? { ...c, title: w.title, text: w.text } : c;
          }),
        );
      })
      .catch(() => {
        /* Quedan los textos del código. */
      });
    return () => {
      alive = false;
    };
  }, [view.needsWriting, view.key]);

  return (
    <section className="cc" aria-labelledby="cc-title">
      <p id="cc-title" className="cc-eyebrow">
        Cómo vas · Método AMS
      </p>
      <ul className="cc-list">
        {cards.map((c) => (
          <li key={c.id} className="cc-item" data-tone={c.tone}>
            <span className="cc-dot" aria-hidden="true" />
            <div className="cc-body">
              <h3 className="cc-title">{c.title}</h3>
              <p className="cc-text">{c.text}</p>
              {c.action && (
                <Link href={c.action.href} className="cc-link">
                  {c.action.label}
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
