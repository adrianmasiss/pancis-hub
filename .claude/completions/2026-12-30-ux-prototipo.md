# Prototipo navegable de la navegación nueva (rama ux-prototipo)

30 dic 2026 · Sin unir a main.

## Qué se hizo

- Ruta `/prototipo` con la app nueva: barra Hoy · Entrenar · Nutrición · Progreso · Tú, «✦ Preguntar» y
  «¿Cómo funciona?» en cada sección, sesión de entreno, primer uso completo (registro, recorrido,
  cuestionario de 6 pasos, bienvenida) y panel de prueba (cuenta nueva/con datos, sin conexión,
  cargando/error/vacío por sección, reiniciar primer uso).
- Código en `src/prototipo/` y `src/app/prototipo/`. Reusa los componentes reales de `src/mobile`.
  Datos de ejemplo y estado en `localStorage` (`pc-prototipo-v1`); no lee ni escribe la base.
- Único archivo existente tocado: `src/proxy.ts`. `/prototipo` responde 404 si `prototipoHabilitado()`
  es falso (producción). Donde está habilitado, `/anatomy/*` pasa sin sesión para el maniquí 3D.
- Habilitado: `VERCEL_ENV=preview`, `next dev` o `PROTOTIPO_UX=1`. Nunca con `VERCEL_ENV=production`.
- `docs/ux/leyes-ux.md` (guía copiada) y `docs/ux/jerarquia.md` (tabla de niveles propuesta).

## Verificado

- tsc, eslint y vitest (1769) limpios.
- Vista previa `pancis-hub-git-ux-prototipo-adrians-projects-12ee11f6.vercel.app/prototipo`: 200 en las
  rutas, 404 en una ruta que no existe, GLB 200. Producción `/prototipo` no lo sirve.
- `vercel curl` crea solo un secreto «Protection Bypass for Automation» en el proyecto; se revocó.

## Entregables

- Capturas lado a lado y revisión: https://claude.ai/artifact/9b5izquTXXUJJgaCq5Gzfe
- La lista de niveles del dueño no estaba en el historial; la tabla es una propuesta para corregir.

## Pendiente

- Prueba con tres personas (último punto de la lista de la guía).
- Controles secundarios por debajo de 48 px (pestañas 42, días 28, agua 38, Ajustes 32–40): decidir en
  ronda 2 si se agrandan, porque cambia su tamaño visible.

## 2027-01-01 · Paso 1 de las decisiones del mockup (antes y después)

Decisiones del dueño en el artifact «Pancis Hub antes y después» (JZY1GmsQNiv8jsWeNF9oSA). Paso 1, ajustes
directos, en `ux-prototipo`:

- Hoy: barra «Pregúntale algo a tu copiloto»; la flecha de Nutrición abre Mi plan; agua y peso vuelven a
  las dos tarjetas de la app (`m-home-pair`).
- Entrenar: figura fija transparente (`src/prototipo/img/cuerpo.png`, sacada del modelo 3D real sin
  fondo) y «Ver en 3D» monta el modelo; sin la lista repetida de la rutina. Rutinas navegables
  (`biblioteca.tsx`): rutina por dentro con días y ejercicios, «Usar esta rutina» con antes y después,
  biblioteca con búsqueda, filtro y favoritos, y la ficha del ejercicio (datos reales del catálogo local).
- Nutrición: resumen como antes, arriba; comidas debajo; agua al final. Al abrir una comida, la tabla de
  alimentos con kcal y anillos de P/C/G, como en la app. Explorar (`explorar.tsx`): búsqueda y recientes
  primero y cada herramienta abre su pantalla (biblioteca, ficha, comparar, escanear, comer fuera,
  recetas, despensa). Valores de alimentos por 100 g de USDA FoodData Central.
- Tú: Face ID con interruptor (ya funciona); los colores, en una hoja desde «Color de acento».
- Registro: el de la app (LoginStage, IconField, PasswordField, registerSchema), con la letra de la app;
  no crea cuentas.
- Check-in «· 2 min».
- Mi plan sin «+»: recomendación, queda a decisión del dueño.

Pendiente: paso 2 (opciones premium de Cambiar hoy, cardio, opciones del ejercicio, Explorar, copiloto con
chat y primer uso).

## 2027-01-01 · Paso 2: diseños para elegir

Cada pieza tiene «Actual» y dos diseños (A, B) hechos con los tokens de la app, que se cambian en vivo desde
el panel de prueba (sección «Diseños para elegir»; estado `disenos` en `pc-prototipo-v1`). Catálogo en
`src/prototipo/variantes.ts`; piezas comunes (bisel doble, botón isla, comparador) en `piezas.tsx`; estilos
`.p-*` al final de `prototipo.css`.

- Cambiar hoy: Tarjeta (razones a la vista en Hoy) · Isla (barra + mosaico con lo que cambia). Antes y
  después en comparador.
- Cardio (`pantallas/cardio.tsx`): Anillo (anillo semanal + «+») · Un toque (tipos como botones). Hoja de
  registro con tipo y minutos; se guarda en el estado y se puede deshacer.
- Opciones del ejercicio: Mosaico · Ficha.
- Explorar: Bento · Estante.
- Copiloto: Contexto (qué datos usa) · Pantalla (chat a pantalla completa). En los tres, el chat responde:
  pregunta, «pensando», respuesta de ejemplo con «Basado en», propuesta con antes/después y «Sí, aplicar»,
  «¿Por qué?» y Evidencia (dice que sale de tus datos, no de un estudio). Respuestas en `textos.ts`.
- Primer uso: Historias (barras, foto de acceso de fondo, avanza cada 6 s) · Vista previa (una pieza real
  de la app por pantalla). Bienvenida con caminos en bisel.
- Arreglo: los iconos dentro de chips quedaban encima del texto (`.p-chip-ico`).

Pendiente: que el dueño elija; lo elegido se lleva a la app en su propia rama.

## 2027-01-01 · Paso 3: pulido de lo elegido

Elección del dueño: Cambiar hoy = Isla, Cardio = Un toque, Opciones = Ficha, Explorar = Bento, Copiloto =
Actual, Primer uso = Historias. Ahora son el diseño por defecto del prototipo (`INICIAL.disenos`).

- Isla premium (`Isla` con `iconos`): bandeja de bisel, vidrio con degradado, reflejo al aparecer, icono
  con halo y flecha en círculo naranja; en vez del texto partido, los iconos de los 5 motivos. El mosaico
  de la hoja lleva lo que cambia en cápsula naranja y el antes/después va en bisel con brillo.
- Ficha del ejercicio: cabeza en bisel con la foto enmarcada, músculos, nombre y las series en puntos;
  acciones rápidas con halo; «Cambiar solo hoy» como isla premium; «Saltar» con icono.
- Explorar · Bento: cada herramienta abre con su tarjeta en grande (`Cabeza` con `icono`): biblioteca,
  ficha de alimento, comparar, comer fuera, restaurante, recetas, receta y despensa. Escanear sigue igual.
- Historias: cada historia lleva la ilustración de la Vista previa (Día A, calorías, tendencia de peso).
- Probado: tsc, eslint, prettier; flujo3 (10 ok) y flujo4 (9 ok), sin errores de consola.

## 2027-01-01 · Sin tarjetas dentro de tarjetas

El dueño no quiere la bandeja con borde por detrás (bisel doble). `Bisel` ahora es una sola superficie; la
isla ya no va en bandeja; la foto de la ficha sin marco; el comparador antes/después sin cajas (antes
tachado, después en naranja); la fila de la ilustración de calorías separada por una línea. Mismos flujos
(flujo3 10 ok, flujo4 9 ok).

## Paso 4: pieles de los componentes (1 ene 2027)

Pedido: «opciones de diseño basándose en Spotify, Netflix, Disney…». Aclaró que se refería a cómo se ven los
componentes, no al orden de las apps; el primer intento (Hoy reordenado como esas apps, commit 0ceefb0) se
deshizo en este mismo paso.

Ahora hay «Piel de los componentes» en el panel de prueba (estado `piel`, por defecto «actual»), que pone
`data-piel` en `.m-app` y afecta toda la app del prototipo, hojas incluidas. Todo vive en
`src/prototipo/pieles.css`:

- **Spotify:** plano, sin bordes, esquinas de 8 px, carátulas cuadradas, píldoras en negrita, chips grises llenos.
- **Netflix:** negro, esquinas de 4–6 px, botón blanco rectangular, pestañas subrayadas, aros blancos, un pequeño salto al tocar.
- **Disney+:** marco fino que se enciende al tocar, sombra profunda, MAYÚSCULAS espaciadas.

Piezas cubiertas: tarjeta, fila, botones, botón de inicio, chips, pestañas, segmentado, Preguntar, buscador, isla,
mosaico, bento, acciones rápidas, miniaturas y hojas. El orden, el contenido, la barra de abajo y el naranja no cambian.

Pruebas: tsc, eslint, prettier; flujo3 10/10, flujo4 9/9, flujo6 4/4 (el panel cambia la piel), sin errores.
Revisión: https://claude.ai/artifact/BnZ2EEiXJE1W3Dan5uLCw6

## Paso 5: movimiento y detalle (2 ene 2027)

Pedido: varias propuestas con pantallas llamativas, mucha animación y detalle minimalista, sin cambiar ni
complicar el uso. «Movimiento y detalle» en el panel de prueba (estado `mov`, por defecto «actual»); pone
`data-mov` en `.m-app` y en `<html>` (transiciones entre pantallas). Se combina con cualquier piel.

- **Pulso:** onda naranja desde el dedo en cada toque (span fijo en body, se borra al terminar), latido al soltar,
  cifras que cuentan, entrada con impulso, disco que gira, gotas con rebote, destello del anillo.
- **Luz:** las superficies se enfocan al entrar, reflejo que sigue al dedo (`--lx/--ly` por cuadro con rAF),
  filamento cónico una vez por el borde de las tarjetas `data-glow`, cifras que se enfocan, fundido entre pantallas.
- **Cinético:** cifras como marcador (tiras 0–9 por dígito, texto real en `sr-only`), títulos que suben de una
  ranura (clip-path + translate), tarjetas que se descubren, y la pantalla anterior se aleja.

Código: `src/prototipo/movimiento.tsx` (`Movimiento`, `Cifra`), `movimiento.css`; `Cifra` se usa en Hoy (kcal,
macros, agua, peso) y en Entrenar (ejercicios, series, minutos). Con «reducir movimiento» solo quedan fundidos y
las cifras aparecen en su valor.

Se corrigió un cuadro gris en la transición de Luz (el desenfoque sobre la pantalla entera); ahora es un fundido con escala.

Pruebas: tsc, eslint, prettier; flujo7 20/20 (valores finales exactos, con y sin reducir movimiento, sin ondas
sueltas), flujo3 10/10, flujo4 9/9, flujo6 4/4, sin errores de consola.
Revisión con videos: https://claude.ai/artifact/X8pZMkCgkGwbpKDLyetXvW

### Paso 5b: verlo despacio (2 ene 2027)

El dueño no alcanzaba a apreciar el movimiento en los videos. Dos cambios:

- **Prototipo:** «Cámara lenta» (Normal, ½, ¼) en el panel, debajo de «Movimiento y detalle» (estado `lento`).
  Cada cuadro pone `playbackRate` a todas las animaciones y transiciones CSS, incluidas las del cambio de
  pantalla; las cifras que cuentan usan el mismo factor.
- **Revisión:** videos grabados a ¼ real con un reproductor que sincroniza los cuatro. Tiene pausa, cuadro a
  cuadro, velocidades (Real, ½, ¼, ⅛), línea de tiempo, marcas por momento, ver una sola y atajos de teclado.

Pruebas: flujo7 con cámara lenta 20/20 y flujo4 sin errores; el reproductor probado a 1280 y 390 px (16/16).

## Paso 6: rediseño de lo elegido (2 ene 2027) · rama `ux-prototipo-componentes`

Pedido: que las piezas elegidas en el paso 3 también tengan diseños y opciones nuevos, no solo pieles o movimiento
encima. Las cinco piezas (isla de Cambiar hoy, Cardio un toque, ficha del ejercicio, Bento de Explorar y
Historias) tienen tres direcciones más, con el mismo uso, lugar y orden:

- **Aurora:** luz naranja detrás de la pieza principal que se enciende y deriva; un filo de luz recorre el borde
  (`@property --p-giro`). Iconos con halo; tramos y series que brillan.
- **Monolito:** sin cajas, entre líneas finas que se trazan al aparecer; tipografía grande, índice 01·02 (la hoja
  de Cambiar hoy pasa a lista), rejilla de líneas en el Bento. El naranja queda solo en lo que tocas.
- **Relieve:** piezas con luz arriba y canto abajo que se asientan al aparecer, se inclinan hacia el dedo
  (`acabados.tsx`, `--p-rx/--p-ry`) y se hunden al apretar; el botón naranja es una tecla con canto.

Estado `acabados` por pieza (por defecto «elegido»), atributos `data-ac-<pieza>` en `.m-app`, estilos en
`src/prototipo/acabados.css`. En el panel: «Rediseño de lo elegido» (las cinco a la vez o una por una, con «Ver»).
Marcas nuevas: `Isla pieza`, `data-pieza` en el mosaico, `.p-cambio-res`, `.p-cardio-toque`, `.p-ficha`.
«Reducir movimiento» deja el diseño y quita el movimiento.

Pruebas: tsc, eslint, prettier. flujo8 57/57 (las 4 opciones × con y sin reducir movimiento: la isla abre, 5
motivos, antes/después, aplicar, cardio, ficha, bento, historias; Relieve se inclina). flujo3, flujo4 y flujo7
(20) siguen igual, sin errores de consola.
Revisión: https://claude.ai/artifact/TyaVRNPE6xGk8ba9p6EVo1
