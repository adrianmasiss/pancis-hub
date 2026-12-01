# Ajustes de entrenamiento tras usar la app (2026-11-30)

1. Ejercicios con una sola imagen (prod): Curl bayesiano, Extensión katana,
   Sentadilla péndulo (fotos del usuario). Sin imagen: 0 en prod.
2. Sesión activa: `exerciseImages` prefiere gif_url; sin GIF, las dos fotos
   alternan (`AlternatingPhotos`, exportada de exercise-detail).
3. «Dejar en curso»: `startSession` redirigía a /entrenamiento y la pantalla
   abría la sesión sola si tenía < 2 min; «atrás» desde Hoy la reabría.
   Ahora redirige a `?vista=sesion`, sin apertura por tiempo, y salir es
   volver atrás. Probado con Playwright (botón y atrás del sistema).
4. Sonido de fin de descanso: `src/lib/rest-sound.ts` (Web Audio, 4 sonidos
   + ninguno, en localStorage), selector en Perfil › Notificaciones; móvil y
   escritorio. `unlockAudio()` en el primer toque (iOS).
5. Editor de rutina: nombre de la rutina y de cada día (`savePlanEdits` acepta
   `name` y `days[].name`). Cuestionario IA: nombre opcional en el resumen.
6. Sustitutos: mínimo 5 (`rankAtLeast` relaja el umbral si faltan; la IA elige
   5-6 y se completa con el motor).
8. Enlace a Google (videos del ejercicio / info nutricional del alimento) en
   fichas móvil y escritorio: `src/lib/google-search.ts`, pestaña nueva.

7 (cardio) quedó como propuesta para decidir con el usuario.
