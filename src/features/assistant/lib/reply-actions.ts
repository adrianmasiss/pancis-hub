/**
 * Botones con los que termina una respuesta del copiloto (Guía §14.4): la IA
 * elige claves de esta lista y la app pone la etiqueta y el destino, así no
 * puede inventar una pantalla.
 */
export const REPLY_ACTIONS = {
  check_in: { label: "Ver mi check-in", href: "/progreso" },
  registrar_peso: { label: "Registrar peso", href: "/progreso" },
  chat_plan: { label: "Cambiar mi plan", href: "/nutricion/chat" },
  exportar_pdf: { label: "Exportar PDF", href: "/nutricion/pdf" },
  generar_plan: { label: "Armar plan del método", href: "/nutricion/generar" },
  comparar: { label: "Ver en Comparar", href: "/nutricion/comparar" },
  perfil_metodo: { label: "Perfil del método", href: "/configuracion/metodo" },
  metodo: { label: "Leer el Método AMS", href: "/evidencia/metodo" },
  rutina: { label: "Ver mi rutina", href: "/entrenamiento" },
  objetivos: { label: "Revisar mis objetivos", href: "/configuracion" },
  chat_rutina: { label: "Cambiar mi rutina", href: "/entrenamiento/chat" },
} as const;

export type ReplyActionKey = keyof typeof REPLY_ACTIONS;
export const REPLY_ACTION_KEYS = Object.keys(REPLY_ACTIONS) as [
  ReplyActionKey,
  ...ReplyActionKey[],
];

export function resolveReplyActions(keys: readonly string[] | undefined) {
  const seen = new Set<string>();
  return (keys ?? [])
    .filter(
      (k): k is ReplyActionKey =>
        k in REPLY_ACTIONS && !seen.has(k) && !!seen.add(k),
    )
    .slice(0, 3)
    .map((k) => ({ key: k, ...REPLY_ACTIONS[k] }));
}
