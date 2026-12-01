# Cardio y renombre DSF → AMS (2026-11-30)

- Cardio: tabla `cardio_sessions` (migración 20261201000000, aplicada sólo en
  local). `src/features/cardio/`: `lib/met.ts` (12 actividades con MET y código
  del Compendium 2011, intensidad por prueba del habla, ranking «¿qué quema
  más?»), `queries.ts` (semana lun–dom, peso más reciente o 70 kg),
  `actions.ts` (log/delete/restore; kcal se calculan en el servidor).
  UI: `CardioCard` en Entrenar › Hoy, meta 2–3 sesiones/semana del método.
- DSF → AMS en todo texto visible, prompts, base.md (regenerado con
  `npm run metodo`) y comentarios. Identificadores internos guardados en DB
  (`method: "dsf"`, `dsf_function`, `metodo-dsf:`) y migraciones aplicadas sin
  tocar. Historial de chats en prod conserva «DSF».

## Documentos del método (misma fecha)
- base.md y plantillas.md reemplazados por los del usuario (autor: Adrian
  Masís Salazar). Nueva `knowledge/personalizacion.md` (guía de la app),
  exportada como GUIA_MD; no va a la IA.
- Lector: `/evidencia/metodo` (índice, búsqueda por servidor `?q=`, sección
  `?doc=&s=`), móvil y escritorio. `lib/markdown.ts` (parser propio, sin
  HTML), `components/method-markdown.tsx`, estilos `.method-doc`/`.method-toc`
  en globals.css. Ruta añadida a MOBILE_READY. Entrada «Documento principal»
  arriba en Evidencia (móvil y escritorio).
