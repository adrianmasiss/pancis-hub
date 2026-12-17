# ux-arreglos — barra inferior, desborde lateral, rebote y fecha (2026-12-17)

Rama `ux-arreglos` desde main=37f5a53. Sin unir a main.

## Causas encontradas

1. **Desborde horizontal en Nutrición › Hoy** (`/nutricion`, también `?vista=plan`):
   la cabecera «Plan de comidas» + Chat + PDF + Copiar día medía 376 px en un
   teléfono de 360. El documento se ensanchaba, la página se podía arrastrar de
   lado («flota») y el navegador colocaba lo fijo (barra inferior, menú del «+»)
   contra esa ventana más ancha: la barra salía corrida/cortada. Medido con
   Playwright: `.m-tabbar-wrap` pasaba a 0→376.
2. **Ningún ancestro con `transform`/`filter`/`contain`**: comprobado en
   ejecución en todas las pantallas; no era esa la causa.
3. **`100dvh` en `.m-app`, `.m-screen` y `.m-active`**: rehacía el acomodo cada
   vez que la barra del navegador aparecía o se escondía en pleno scroll.
4. **Transición de vista**: el grupo `m-tabbar` animaba de la caja vieja a la
   nueva; si la barra del navegador cambió entre capturas, cruzaba la pantalla.
5. **Teclado de iOS**: con un campo enfocado, lo fijo abajo queda a media
   pantalla al hacer scroll.
6. **Fecha de nacimiento**: Safari de iOS da a `input[type=date]` su ancho
   nativo e ignora `width: 100%`. Chromium no lo reproduce.

## Cambios

- `src/mobile/screens/nutrition/today.tsx` + `mobile.css`: `.m-plan-head`
  envuelve; las acciones bajan a su fila cuando no caben.
- `mobile.css`: `.m-app { overflow-x: clip }` (red de seguridad, no crea
  contenedor de scroll); `overscroll-behavior: none` en html/body con `.m-app`;
  `100svh` en lugar de `100dvh` en `.m-app`, `.m-screen`, `.m-active`;
  `::view-transition-group(m-tabbar) { animation: none }`; barra y mini barra de
  sesión ocultas mientras un campo de texto tiene el foco.
- `globals.css`: fecha/hora con `min-width: 0; max-width: 100%`;
  en el cuestionario (`.qf-flow`) sin apariencia nativa y `.qf-flow` con
  `overflow-x: clip`.
- `e2e/movil-sin-desborde.spec.ts`: 24 pantallas a 360 px sin desborde (el
  recorte de `.m-app` NO cuenta como arreglo) y la fecha del registro alineada.
  Comprobado que falla con el código anterior.

## Pendiente de verificar en el teléfono

- iPhone (Safari y app instalada): ancho de la fecha y barra con teclado.
- Android (Chrome y APK): sin «tirar para recargar» en la vista móvil (efecto
  buscado de `overscroll-behavior: none`).
