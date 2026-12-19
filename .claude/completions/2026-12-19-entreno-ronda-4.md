# Entreno-mejoras, ronda 4 (probada en iPhone a 390 px)

Rama `entreno-mejoras`, sin unir a main. Migraciones: ninguna.

## Qué cambió

1. **Sesión**: el RIR vuelve a ir en la fila de cada serie y es el único control. Muestra el objetivo en gris hasta que se elige otro valor. Se quitó la fila «RIR 0 1 2 3 4+». La rejilla (`30px 1fr 1fr 0.78fr 44px`) queda alineada con los títulos; las casillas miden 44 px de alto, con el número a 17 px y la unidad a 11 px. El texto de ayuda quedó en una línea.
2. **Pausa**: se pausa y se reanuda tocando el tiempo, sin hojas. En pausa el tiempo se atenúa y cambia al ícono de pausa. Se detienen la sesión y el descanso. Corregido: terminar estando en pausa ya no suma esa pausa a la duración. La pista «Toca el tiempo para pausar» sale una sola vez.
3. **Anillo**: lleva una insignia de lista y la pista «Toca para ver todos» (una vez, cuando el anillo está a la vista).
4. **Botón redondo cortado**: es la barra de herramientas de Vercel, que solo aparece en las vistas previas, no en la app. Además, el «+» de la app ya no tapa la última tarjeta cuando está la barra «Entrenando». Esa barra ya no se monta sobre el campo del copiloto ni sobre Entrenar › Hoy.
5. **Cuánto sube la carga**: los valores van a 13 px y el resaltado envuelve el número. Las tres filas tienen la misma estructura y bajan juntas por container query. La barra muestra 1,25 kg en vez de 1,3 (`fmtKg`).
6. **Citas del copiloto**: se abren en una hoja que sube encima del chat (`CitationSheet` + `citationPreview`). La hoja muestra título, autores, revista y año, el pasaje que respalda la respuesta, el nivel de evidencia y el DOI o enlace. Se cierra deslizando hacia abajo y el chat queda donde estaba.
7. **Series por músculo**: `MuscleFill` dibuja barras que se llenan hacia la meta, con la banda del rango, el tope prudente y el «antes» fantasma. La transición es de 640 ms con `clip-path`. Es el mismo componente en el armador, el editor y el antes y después. Nunca bloquea.
8. **Agregar ejercicio**: la guía se calcula en el teléfono (`guideKit` + `lib/guide-draft.ts`). En local, la fila tardaba 150–265 ms y la guía 710–870 ms; ahora las dos tardan 77–132 ms, en el mismo cuadro.
9. **«Dónde y con qué»**: el inventario solo aparecía después de responder «¿Dónde entrenas?», en el paso 3 de 7 de «Tu rutina». La cuenta del usuario no tiene `location` y la sección de salud está incompleta. Ahora hay acceso directo en Perfil y en el perfil del método (`?seccion=equipo`, `saveEquipment`).
10. **Proporciones** revisadas en Entrenar a 360 y 390 px (rutinas, hoy, sesión, lista, confirmar, armador, ficha).

## Cómo probar

- `npx vitest run` (incluye `session-clock.test.ts` y `fmtKg`).
- `E2E_PORT=3100 npx playwright test e2e/sesion-movil.spec.ts` prueba el RIR en la fila y la pausa.
- Vista previa en el teléfono: Entrenar → Empezar; tocar el tiempo; tocar la casilla RIR; Perfil → «Dónde y con qué»; en Copiloto, tocar «Basado en: …».
