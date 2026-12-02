"use client";

import { useEffect } from "react";

/**
 * Cambia la burbuja de validación del navegador («Completa este campo», gris,
 * con su flecha) por una de la app. Escucha `invalid` en toda la página, así
 * cubre cualquier formulario con `required`, `min`, `type="email"`… sin
 * tocarlos uno por uno. Solo habla del primer campo que falla, lo enfoca y
 * se va al escribir o a los 4 s.
 */
export function ValidityBubble() {
  useEffect(() => {
    let bubble: HTMLDivElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let shownFor: HTMLFormElement | null = null;
    let cleanupField: (() => void) | null = null;

    const hide = () => {
      clearTimeout(timer);
      cleanupField?.();
      cleanupField = null;
      const old = bubble;
      bubble = null;
      if (!old) return;
      old.dataset.state = "closed";
      setTimeout(() => old.remove(), 180);
    };

    const onInvalid = (event: Event) => {
      const field = event.target as
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      if (!(field instanceof HTMLElement) || !("validity" in field)) return;
      event.preventDefault();
      // `invalid` llega una vez por campo: solo el primero del envío.
      if (field.form && shownFor === field.form) return;
      shownFor = field.form;
      queueMicrotask(() => (shownFor = null));

      hide();
      field.focus({ preventScroll: false });
      const rect = field.getBoundingClientRect();
      const el = document.createElement("div");
      el.className = "pc-validity";
      el.setAttribute("role", "alert");
      el.textContent = messageFor(field);
      // En el body: dentro del diálogo (que usa transform) `fixed` se
      // mediría desde el diálogo y no desde la ventana.
      document.body.appendChild(el);
      const top = rect.bottom + 8;
      const left = Math.min(
        Math.max(12, rect.left),
        window.innerWidth - el.offsetWidth - 12,
      );
      el.style.top = `${top}px`;
      el.style.left = `${left}px`;
      el.style.setProperty(
        "--pc-validity-arrow",
        `${Math.min(Math.max(14, rect.left + 18 - left), el.offsetWidth - 20)}px`,
      );
      el.dataset.state = "open";
      bubble = el;

      const off = () => hide();
      field.addEventListener("input", off, { once: true });
      field.addEventListener("change", off, { once: true });
      window.addEventListener("scroll", off, { once: true, capture: true });
      cleanupField = () => {
        field.removeEventListener("input", off);
        field.removeEventListener("change", off);
        window.removeEventListener("scroll", off, { capture: true });
      };
      timer = setTimeout(hide, 4000);
    };

    document.addEventListener("invalid", onInvalid, true);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      hide();
    };
  }, []);
  return null;
}

/** El mensaje en español de la app, sin depender del idioma del navegador. */
function messageFor(
  field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
): string {
  const v = field.validity;
  if (v.valueMissing)
    return field instanceof HTMLSelectElement ||
      (field instanceof HTMLInputElement &&
        ["checkbox", "radio", "file"].includes(field.type))
      ? field instanceof HTMLInputElement && field.type === "file"
        ? "Elige un archivo."
        : "Elige una opción."
      : "Completa este campo.";
  if (field instanceof HTMLInputElement) {
    if (v.typeMismatch)
      return field.type === "email"
        ? "Escribe un correo válido, como nombre@correo.com."
        : field.type === "url"
          ? "Escribe un enlace válido."
          : "Revisa el formato.";
    if (v.rangeUnderflow) return `El mínimo es ${field.min}.`;
    if (v.rangeOverflow) return `El máximo es ${field.max}.`;
    if (v.stepMismatch) return "Usa un valor redondo.";
    if (v.badInput) return "Escribe un número.";
  }
  if (v.tooShort && "minLength" in field)
    return `Escribe al menos ${field.minLength} caracteres.`;
  if (v.tooLong && "maxLength" in field)
    return `Máximo ${field.maxLength} caracteres.`;
  if (v.patternMismatch) return field.title || "Revisa el formato.";
  return field.validationMessage || "Revisa este campo.";
}
