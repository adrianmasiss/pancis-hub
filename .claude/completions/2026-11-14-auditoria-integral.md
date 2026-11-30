# Auditoría integral — 2026-11-14

Revisión de toda la app sin tocar código: consistencia, tiempos de carga, datos
incompletos y madurez por módulo. Base: `main` en d5b496d con el árbol limpio
(solo `tmp/` sin seguimiento).

## Cómo se midió

- Puertas de calidad en el repo: `tsc --noEmit` OK, `eslint .` OK, `vitest run`
  769/769 en 85 archivos.
- Build de producción en la scratchpad (copia del repo + `cp -c -R node_modules`),
  `next start -p 3400` contra Supabase local, usuario demo.
- Playwright: cada ruta 3 veces, mediana de TTFB/load, bytes por tipo de
  recurso, errores de consola, shell que se renderizó. Escritorio 1440×900 e
  iPhone 14. Scripts en la scratchpad de la sesión (`medir.mjs`, `capturas.mjs`).
- Suite e2e completa con `E2E_PORT=3400`: 7 pasan, 9 fallan, 17 no corren (9,4 min).

## Veredicto: 72 / 100

Sólido en motor, datos y seguridad básica; le faltan tres cosas para 100:
(1) ninguna cifra inventada en pantalla, (2) una sola app en el teléfono y una
sola forma de escribir números, (3) una suite e2e que proteja lo anterior.

## Hallazgos por prioridad

### Críticos (datos falsos o pérdida de datos)

1. **«Hoy» de escritorio pinta cifras inventadas.** `src/app/(app)/page.tsx`
   usa `MAQUETA` (2480 kcal, 189 g proteína…) cuando no hay objetivos, y las
   tarjetas Sueño (`6 h 40`), Actividad (`62 min`, barras Lun–Dom fijas),
   Adherencia (28 días al 92 %) y el héroe del Copilot («Sube la proteína del
   desayuno…», «pectoral al 71 %») no leen ninguna consulta
   (`v11-activity-and-sleep.tsx`, `v11-adherence-tracker.tsx`,
   `v11-copilot-hero.tsx`). No existe tabla de sueño en `database.ts`. En el
   teléfono «Inicio» sí es real: el mismo usuario ve dos verdades.
2. **El Asistente de escritorio sugiere preguntas con datos falsos**
   (`assistant-chat.tsx:25-39`: «410 kcal», «pectoral 71 %», «SUEÑO 6 H 40») y
   el texto de bienvenida promete «tu sueño de anoche» (es-419.ts:561).
3. **Los 10 hallazgos de la auditoría del 2026-11-08 siguen abiertos**
   (`tmp/auditoria-2026-11-08/INFORME.md`): copiar comidas con alimentos
   externos pierde ingredientes y devuelve éxito; restaurar versiones no es
   atómico y rompe la relación con comidas registradas; exportación incompleta;
   `next=/\evil.com` sale del dominio en `auth/confirm`; zona horaria sin
   validar puede tumbar el cron de recordatorios; `clearLive` antes de
   `finishSession`; guardado parcial del perfil; foto no sigue la fecha de la
   medición; reordenar solo por arrastre.
4. **Exportación «completa» omite 14 tablas con dueño**: `recipes`, `foods`
   (personalizados), `measurement_segments` (solo anidado), `diet_template_versions`,
   `workout_plan_versions`, `ai_messages`, `ai_citations`, `ai_tool_calls`,
   `copilot_requests`, `food_portions`, `push_subscriptions`, `recommendations`,
   `reminder_log`, `audit_logs`. Sin paginar (tope de 1000 filas).

### Inconsistencias (misma pregunta, respuestas distintas)

5. **Qué día toca entrenar**: escritorio = el siguiente a la última sesión
   (Día B); teléfono = el primero sin hacer esta semana (Día A). Mismo usuario,
   misma fecha, dos respuestas (`entrenamiento/page.tsx:140` vs `week-data.ts:53`).
6. **Cambio de peso**: Inicio «−4,5 kg en 4 sem» (28 días antes de la última
   medida, la más cercana sin pasarse), Progreso «−4,3 kg en 4 semanas» (primera
   medida dentro del rango), Perfil «−4,9 kg desde julio». Tres cifras.
7. **Tres convenciones numéricas**: `Intl/toLocaleString("es-419")` en 53
   sitios (escritorio: «2,091 kcal», «2.45 L»), `"es-CR"` en 45 (teléfono:
   «2.091», «2,45 L»), y `formatNumber` con espacio fino («2 070») más
   `formatDecimal` con coma. Decidir una y centralizar en `src/lib/format`.
8. **Dos apps en el teléfono**: `/recetas`, `/despensa`, `/academia`,
   `/historial` y `/nutricion/comparar` renderizan el shell de escritorio con
   otra barra inferior (4 iconos sin rótulo y sin Copiloto), otra cabecera y
   otra tipografía (`src/mobile/routes.ts` MOBILE_READY).
9. **Nombre del asistente**: «Asistente» (riel y título), «Copilot» (botón
   superior y héroe), «Copiloto» (teléfono).
10. **Ortografía sin tildes en `es-419.ts`** (29 casos): «¿Que quieres ajustar
    hoy?», «Aprende el porque detras», «Mias», «Como puedo ajustar…», «Que
    ganas / Que cambia». Rompe el acabado premium.
11. Seed demo con rótulos incoherentes («Full body 3 dias» tiene 2 días; «Dia
    A» sin tilde). Solo afecta a local, pero es lo que se ve al probar.

### Rendimiento

TTFB local 110–480 ms y load < 600 ms salvo `/nutricion/alimentos` (2,1 s por
2,7 MB de imágenes) y `/evidencia` (1,0 s). El servidor está bien; el peso del
cliente no:

| Ruta | JS (sin comprimir) | CSS | Imágenes |
|---|---|---|---|
| Escritorio `/` | 1,3 MB | 444 KB | 259 KB |
| Escritorio `/progreso` | 2,6 MB | 470 KB | 259 KB |
| Teléfono cualquier pestaña | 2,6 MB | 733 KB | 28 KB |
| Teléfono `/entrenamiento` | 3,2 MB | 733 KB | 414 KB |
| Teléfono `/nutricion/comparar` | 3,8 MB | 1,35 MB | 84 KB |
| Escritorio `/nutricion/alimentos` | 1,65 MB | 541 KB | **2,8 MB** |
| Teléfono `/entrenamiento?vista=biblioteca` | 3,2 MB | 733 KB | **1,4 MB** |

12. **CSS global de 37 557 líneas**: `globals.css` (7290) + `mobile.css` (9674)
    + `movil.css` (1069) se cargan en todas las rutas; en el teléfono además las
    hojas de nutrición/entrenamiento de escritorio. Objetivo: < 150 KB por ruta.
13. **Chunks duplicados y pesados**: zod completo dos veces (292 KB × 2, `zod`
    importado desde 26 componentes cliente vía `schemas.ts`); recharts 416 KB;
    `barcode-detector` + `canvas-confetti` juntos en un chunk de 245 KB que
    viaja a páginas que no escanean; `motion` (framer) en el shell móvil, en
    cada página.
14. **Seis fuentes en cada carga (249 KB)**: Geist Sans, Geist Mono, Karrik
    regular e itálica, Manrope y Saira. `tipografia.css` anula Karrik y Mono a
    Geist, así que Karrik se descarga para no usarse; Manrope/Saira se cargan
    también en escritorio.
15. **Imágenes PNG sin optimizar**: `nutrition-editorial.png` 2,2 MB y
    `auth-gym.png` 2,7 MB; 33 `<img>` frente a 1 `next/image`, 10 con
    `loading="lazy"`.
16. **Cascada de consultas por petición**: layout (`getUser` → `profiles` →
    `createSignedUrl` → `workout_sessions`) y luego la página repite `getUser`
    y `profiles.timezone` antes de su `Promise.all`. Son 5–7 viajes en serie a
    Supabase antes de que la página empiece; en Vercel (≈30–60 ms cada uno)
    son 200–400 ms de TTFB evitables. `createClient`/`getUser`/perfil no usan
    `React.cache`; 0 usos de `unstable_cache`/`"use cache"`; `isPhone()` se
    evalúa hasta 3 veces por petición.
17. **Acciones que revalidan de más**: 41 `revalidatePath("/")` y 41 de
    `"/nutricion"`; sumar agua rehace Inicio y Nutrición completos. Hay
    `useOptimistic` en 7 pantallas; falta en agua, favoritos y check de comida
    de escritorio.
18. `secondaryByGroup()` (`training-mobile.tsx`) recorre todo `exercise_catalog`
    en tandas de 1000 en cada carga de la biblioteca móvil: debe ser una vista
    materializada o un cálculo cacheado.

### Motion y acabado (Emil)

| Antes | Después | Por qué |
|---|---|---|
| `.enter-card` 200 ms + escalonado, pero las tarjetas de Hoy siguen a opacidad 0 más de 1,2 s tras `load` | Entrada ≤ 300 ms total, sin esperar a hidratar; o `@starting-style` | La primera pantalla se ve vacía un segundo entero (captura) |
| `.pc-dialog[data-state=open]` 420 ms | 240 ms con `cubic-bezier(0.32,0.72,0,1)` | UI > 300 ms se siente lenta |
| Salidas con `ease-in` (`dialog.css:66`, `focus-card.css:68`, `mobile.css:5318`) | `ease-out` 160–200 ms | Nunca ease-in en UI |
| `transform: scale(0)` en `globals.css:6995` y `meal-plan.css:395,444` | `scale(0.95); opacity: 0` | Nada aparece de la nada |
| `--switch-transition: all 0.2s` (`meal-plan.css:353-368`) | Propiedades explícitas | `all` repinta de más |
| Sheet móvil: `y: "100%"` con muelle 0,5 s igual al entrar y al salir | Entrar 0,45 s, salir 0,25 s; usar `transform` para acelerar por GPU | Salida más rápida que entrada; `y` no va por GPU |
| Icono de pestaña: muelle 0,45 s bounce 0,35 en cada toque | ≤ 200 ms sin rebote o ninguno | Se toca decenas de veces al día |
| `transition: width 420–560 ms` en barras (`food-library.css:1345`, `progress-workspace.css:249`) | `transform: scaleX()` ≤ 300 ms | `width` dispara layout |
| 42 `:hover` en `globals.css`, 4 protegidos por `(hover: hover)` | Envolver en `@media (hover: hover) and (pointer: fine)` | Hover pegajoso en las rutas sin portar del teléfono |

Lo que ya está bien: 82 reglas `:active` con `scale(0.97)`, `.m-press` en 259
sitios, 104 bloques `prefers-reduced-motion`, 0 `:hover` en `mobile.css`,
muelle interrumpible en la barra de pestañas, `<Haptic />` en los botones.

### Partes incompletas o sin terminar

19. **Academia**: 2 artículos marcados «Contenido demostrativo» (D-004,
    pospuesto desde julio).
20. **Evidencia**: 20 estudios de muestra; el usuario traerá los artículos.
21. **Rutas sin versión móvil**: Recetas, Despensa, Academia, Historial,
    Comparar (ruta vieja), Catálogo de ejercicios.
22. **`tipografia.css`** es una «prueba» de octubre que sigue en producción;
    decidir y borrar la rama no elegida (Karrik + Mono).
23. **Suite e2e rota**: `e2e/helpers/auth.ts` y tres specs buscan
    `input[name="email"]`; el acceso usa `identifier`. 9 fallan al entrar y 17
    no llegan a correr. Hoy no protege nada.
24. **Docs**: `.claude/COMMON_MISTAKES.md`, `QUICK_START.md` y
    `ARCHITECTURE_MAP.md` son plantillas vacías; `README.md` dice «108 tests»
    y «Pendiente: despliegue». `Info/` (PDF e informes) está versionado.
25. **Sin `not-found.tsx`** propio; la 404 es la de Next.
26. Falta ajustar `eslint.config.mjs:17` (`design_handoff_pancis_hub/**` no
    coincide con `desing-reference/…`), aunque hoy lint pasa.

### Seguridad (revisado, sin novedades graves)

- API routes: `exportar` y `copiloto/avisar` exigen sesión; `cron` exige
  `CRON_SECRET`; `auth/confirm` tiene la redirección abierta ya conocida.
- 45 archivos `"use server"`, 151 acciones; todos comprueban `getUser`. Cuatro
  sin zod (`explain-actions`, `target-actions`, `dieta-demo-actions`,
  `comparison-actions`): revisar que los argumentos sean ids tipados.
- `createAdminClient` solo en caché compartida, búsqueda de usuario, auditoría,
  push e imágenes: usos legítimos.
- `sw.js` nunca cachea Supabase ni `_next`. Correcto.

## Orden recomendado para llegar a 100

1. Cablear o vaciar Hoy de escritorio y el Asistente (quitar `MAQUETA`,
   sueño, actividad, adherencia y sugerencias fijas). Un día.
2. Arreglar los 10 del informe anterior, empezando por copias/restauraciones
   atómicas (función SQL) y la redirección. Dos o tres días.
3. Un solo formateador de números/fechas (`src/lib/format`) y un solo nombre
   para el asistente; pasar tildes a `es-419.ts`. Medio día.
4. Unificar «día que toca» y «cambio de peso» en una función compartida por
   escritorio y teléfono. Medio día.
5. Rendimiento: `React.cache` para cliente/usuario/perfil por petición;
   partir `globals.css`/`mobile.css` por ruta; `zod/mini` o sacar zod del
   cliente; quitar Karrik y cargar Manrope/Saira solo en teléfono; WebP para
   los dos PNG; `motion` solo donde hay gesto. Dos días.
6. Portar Recetas, Despensa, Academia e Historial al shell móvil. Tres días.
7. Reparar la suite e2e (`identifier`) y separar los flujos para que un
   fallo no deje 17 sin correr. Un día.
8. Motion: la tabla de arriba. Medio día.

## Archivos de apoyo

- Mediciones: scratchpad de la sesión, `medidas.json` y `capturas/*.png`.
- Informe anterior: `tmp/auditoria-2026-11-08/INFORME.md`.
