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

## Paso 4: Hoy al estilo de las apps de streaming (1 ene 2027)

Pedido: «opciones de diseño basándose en Spotify, Netflix, Disney y demás». Tres estilos de Hoy, elegibles en
el panel de prueba («Estilo de Hoy»; estado `estilo`, por defecto «actual»):

- **Cartelera** (Netflix): el entreno de hoy como portada a pantalla completa, comidas numeradas (tocar = «Ya
  comí» con deshacer), «Sigue con tu entreno» en miniaturas con barra de avance.
- **Mezcla** (Spotify): saludo por hora sobre lavado naranja, filtros, 6 accesos rápidos, carátulas de rutinas y
  comidas, línea del peso y una mini barra fija con la siguiente comida.
- **Portada** (Disney+/Apple TV): carrusel grande con asomo y puntos, mosaico de 6 secciones, «A continuación».

Código: `src/prototipo/pantallas/hoy-estilos.tsx` (nuevo), `hoy.tsx` (pasa lo que ya calcula como `HoyCtx`),
`estado.tsx`, `variantes.ts` (ESTILOS), `panel.tsx`, estilos `p-fila`, `p-cart-*`, `p-mez-*`, `p-mini`, `p-por-*`
en `prototipo.css`. Sin tarjetas anidadas. Fotos que ya trae la app (`/acceso/fondos`, `/foods`); la foto de cada
comida es de ejemplo. Con cuenta nueva, Hoy vuelve al de siempre.

Pruebas: tsc, eslint, prettier; flujo5 12/12 (los tres estilos y el de siempre), flujo4 9/9, sin errores de consola.
Revisión: https://claude.ai/artifact/BnZ2EEiXJE1W3Dan5uLCw6
