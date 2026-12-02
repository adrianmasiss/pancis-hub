# Base científica, avisos de la casa y rutina en segundo plano (2026-12-01)

## Base científica (respaldo secundario)
- `src/features/method/knowledge/cientifica.md`, convertido de `AMS_Base_cientifica_COMPLETA.pdf` (99,7 % de coincidencia de palabras, 67 reglas contrastadas). Los PDF de la Base de conocimiento y de las Plantillas coinciden con `base.md` y `plantillas.md`, así que esos no cambiaron.
- `knowledge.ts`:
  - 13 secciones `ciencia-*`, una por `##`; `ciencia-referencias` nunca se envía a la IA.
  - `selectScienceSection()` añade, como mucho, UNA sección científica a `methodContextFor`, con el prefijo «Base científica (respaldo secundario)».
- Prompt del asistente: los documentos principales del Método AMS mandan; la Base científica solo respalda o matiza.
- `consultar_metodo` admite los ids `ciencia-*`.
- Evidencia → Método AMS muestra un cuarto documento, «Base científica».

## Sin avisos genéricos
- `useConfirm()` (`components/shared/confirm-dialog.tsx`) reemplaza `window.confirm`; el único uso estaba en plan-exercise-row.
- `ValidityBubble`: sustituye la burbuja nativa de `required`/`type` con una propia, en español.
- `not-found.tsx` con la marca de la app; se borraron los svg de plantilla de `public/`.
- `sonner`: `unstyled`, con material de cristal, chip de ícono teñido por tipo y botones en píldora (`sonner.css`).
- `Sheet`: velo difuminado y panel que entra completo desde su borde con la curva (0.32, 0.72, 0, 1) y sale por el mismo lado (`sheet.css`).
- `/api/plan/pdf` y `/api/exportar` ya no devuelven texto plano: redirigen (login, plan o `?fallo=`) y el selector muestra `.pp-alert`.

## Rutina con IA en segundo plano
- Migración `20261202000100_generacion_rutina_en_segundo_plano.sql`, tabla `routine_generation_jobs`.
- `startRoutineGeneration`:
  - crea el trabajo y responde en menos de 0,5 s;
  - la generación corre en `after()` dentro del `maxDuration` de 300 s;
  - va registrando la etapa en el trabajo;
  - al terminar, manda push si la persona salió y aún no lo ha visto.
- `/entrenamiento/generando`:
  - muestra un anillo con porcentaje, el tiempo aproximado (mediana de sus generaciones anteriores, entre 40 s y 4 min) y la lista de etapas;
  - tiene el botón «Seguir usando la app».
- `RoutineJobWatcher`, en los dos armazones:
  - mientras corre, muestra la píldora «Armando tu rutina» (a la izquierda en el teléfono);
  - al terminar, lanza un aviso con «Ver rutina»;
  - si la pestaña se oculta, manda un sendBeacon a `/api/rutina/avisar` para pedir el push.
- Verificado en local con una generación real: terminó en 11 s con una corrección, y el aviso apareció en otra pantalla.

## Para desplegar
- `npx supabase db push --linked --yes` (la migración nueva) ANTES de subir a main.
