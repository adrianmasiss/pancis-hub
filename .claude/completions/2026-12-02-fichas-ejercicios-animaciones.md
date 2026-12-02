# Animaciones, importar rutina, GIF y fichas de ejercicios (2026-12-02)

En producción (main 11574d2, migraciones 20261202000200 y 20261202000400).

## Animaciones (b01b515)
- Fin de entrenamiento en computadora: aviso con check dibujado (`features/training/celebrate.tsx`).
- Mensajes de chat entran subiendo 6 px; fundido de 200 ms al cambiar de sección (`route-fade.tsx`); pantallas vacías escalonadas.
- Descartado a propósito: mantener presionado para borrar (cambia la UX; decide el usuario).

## Importar rutina
- El aviso lista qué ejercicios están incompletos y qué les falta; la fila lo dice en ámbar.

## Catálogo de ejercicios
- 13 GIF nuevos (de las 66 animaciones libres de hasaneyldrm, emparejadas a mano).
- `scripts/fichas-ejercicios.mjs`: descripción breve para 1.792 ejercicios; la primera frase («Trabaja sobre todo…») se escribe desde los músculos guardados y se resalta en la ficha.
- 321 cambios de músculos propuestos por Gemini, revisados: 240 aceptados, 81 rechazados (`scripts/datos/fichas-decisiones.json`). Correcciones a mano en `fichas-correcciones.json` (ganan siempre).
- Pasos y músculos a mano: Cruz de hierro, Navaja lateral, Push press, Swing a una mano.
- Video de YouTube (youtube-nocookie, carga al tocar, `exercise-video.tsx`) para los 6 sin animación ni dos fotos.
- El resumen de oct 2026 nunca tuvo migración; quedó sustituido por este.

## Pendiente
- Investigar los músculos ejercicio por ejercicio con fuente (la revisión con IA no cuenta como verificada).
- Registro manual de entrenos más fácil (el usuario prefirió esto a enlazar Strava).
- 2 ejercicios sin ficha (el modelo no los devolvió).
