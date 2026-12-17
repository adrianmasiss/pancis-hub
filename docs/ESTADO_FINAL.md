# Estado final de la especificación (paso 9 y cierre)

**Fecha:** 2026-12-17 · **Ramas:** `paso-9` (unida a `main`) y `cierre` · **Fuente:**
`docs/contexto/01-metodo-y-ia/especificacion.md` (secciones 13 y 14).

Este documento dice qué de la especificación está listo, qué falta y por qué.
Los defectos con detalle están en `docs/DEFECTOS_CONOCIDOS.md` (D-P9-01 a
D-P9-09) y las decisiones en `docs/DECISIONS.md` («Paso 9» y «Cierre»).

**Lista 14.1: 13 de 13 cumplen.** La ronda de cierre resolvió D-P9-05 a
D-P9-08; solo D-P9-09 (menor) sigue pendiente.

## Cómo se verificó

| Qué | Resultado |
| --- | --- |
| Pruebas de la §13.1 (cálculos, rutina, progresión, ajustes, seguridad) | Pasan. Se agregó «Sensibilidad» del motor de rutina (lesión, prioridad, equipo, minutos). |
| Usuarios de ejemplo de la §13.2 con los criterios de la §13.3 | `usuarios-ejemplo.test.ts`: los 6 pasan, también el fútbol del usuario 5 (D-P9-06). |
| Unitarias (cierre) | 136 archivos, 1671 pasan; ningún «fallo esperado» ni pendiente. |
| E2E completo del cierre, 2 veces seguidas | 52 pasan y 1 se salta (Dietly) en cada vuelta, unos 8 min por vuelta. |
| Tipos (`tsc --noEmit`) y lint del repo (`eslint src e2e`) | Sin errores ni avisos. |
| E2E completo, 3 veces seguidas | 3 vueltas seguidas: 52 pasan y 1 se salta (Dietly, que necesita su API) en cada una, unos 8 min por vuelta. Una tanda anterior con la Mac saturada (carga 60) falló por tiempos de espera y se repitió completa. |

`npm run lint` sobre todo el directorio marca 5 errores en `desing-reference/`
y `output/`: son carpetas locales ignoradas por git, no código de la app.

## Lista 14.1, punto por punto

| # | Punto | Estado | Qué falta |
| --- | --- | --- | --- |
| 1 | Los 3 documentos cargados, indexados y versionados; sin reglas numéricas a mano | **Cumple** | Cierre: las cifras pasaron a reglas.json 2026.12.17 (142 claves); las de producto van marcadas como tales (D-P9-08). |
| 2 | Registro de reglas y motores que leen de ahí | **Cumple** | — |
| 3 | Registro con datos personales y S1–S6; cuestionarios precargados | **Cumple** | — (e2e nuevo: menor de 18 bloqueado, S6 cambia el plan). |
| 4 | Opción de 5 días con los splits y reglas de la §5.1 | **Cumple** | Cierre: `ul_enfasis5` ya no repite carga alta del mismo músculo en días seguidos, con cualquier prioridad (D-P9-05). |
| 5 | Calorías, macros, volumen y progresión en código, con pruebas 13.1 | **Cumple** | — |
| 6 | Migraciones de la biblioteca (etiquetas v2, 51 descartados) y columnas §5.4 | **Cumple** | — |
| 7 | Selección con semilla y validación de la lista 5.7 | **Cumple** | La validación corre en cada generación. Sobre 4032 combinaciones, 732 rutinas aún traen algún aviso en sus notas (antes 1424), sobre todo abdomen 1 vez en 3 días (D-P9-09). |
| 8 | Metas por serie (7.1) y tarjetas del inicio (7.2) | **Cumple** | Cierre: sin días registrados, la tarjeta de sueño usa lo contestado (D-P9-07). |
| 9 | Revisión semanal y ajustes con confirmación (7.3 y 7.4) | **Cumple** | — (e2e nuevo del check-in con hambre y estrés). |
| 10 | Copiloto con herramientas y confirmación (§8) | **Cumple** | — |
| 11 | Validador de límites duros tras cada generación (§9) | **Cumple** | — |
| 12 | Evidencia conectada al catálogo de fuentes (§10) | **Cumple** | Arreglado en este paso: cada fuente enlaza a su original (D-P9-04). |
| 13 | Cada plan guarda `kb_version` y avisa cuando la base cambia | **Cumple** | — |

## Lo que pidió el paso 9, con su prueba

| Tema | Cubierto por |
| --- | --- |
| Registro S1–S6, menor de 18 bloqueado, «sí» de salud cambia el plan | `questionnaire.test.ts`, `flujos-9-2.test.ts`, `e2e/paso-9.spec.ts`, `e2e/flujo-minimo.spec.ts` |
| Inventario de gimnasio y casa (sin banco ni pelota), cuestionarios precargados | `routine-engine.test.ts`, `equipment.test.ts`, `questionnaire.test.ts` |
| Nutrición: plan al confirmar, «Crea tu plan», rangos hombre y mujer, piso y disponibilidad energética, ajustes de hoy, búsqueda, «solo hoy» en el historial, recálculo con antes y después | `targets.test.ts`, `day-adjustments.test.ts`, `adjust.test.ts`, `e2e/paso-9.spec.ts`, `e2e/ajustes-del-dia.spec.ts`, `e2e/flujo-minimo.spec.ts` |
| Entrenamiento: gimnasio y casa, 5 → 4 días, prioridades, rodilla sin carga 3, rutinas distintas y reproducibles, metas por serie, regreso sin bajar del 85 % | `routine-engine.test.ts`, `usuarios-ejemplo.test.ts`, `answers.test.ts`, `progression.test.ts`, `e2e/coaching-sesion.spec.ts` |
| Inicio: «Cómo vas» con máximo 3 avisos, check-in con hambre y estrés, ajustes con confirmación | `home-cards.test.ts`, `adjust.test.ts`, `e2e/coaching-sesion.spec.ts`, `e2e/paso-9.spec.ts` |
| Copiloto: antes y después, pedidos peligrosos, dolor en el pecho, modo sin números, riñón, diabetes, presión | `plan-edit.test.ts`, `dangerous.test.ts`, `flujos-9-2.test.ts`, `safety.test.ts` |
| Evidencia: créditos, fuentes con enlace y grado, aviso de actualización | `e2e/paso-8.spec.ts`, `e2e/paso-9.spec.ts`, `source-link.test.ts`, `method-update.test.ts` |
| General: teléfono y computadora, claro y oscuro, sin contenido duplicado al entrar | `e2e/action-families.spec.ts`, `e2e/render-performance.spec.ts`, `e2e/nutrition-today-add.spec.ts`, D-E2E-07 |

## Resuelto en el cierre

| Defecto | Cómo |
| --- | --- |
| D-P9-05 · orden de días de `ul_enfasis5` | La §5.7 manda sobre la plantilla: se prueban órdenes y días; énfasis sin compuestos ajenos. |
| D-P9-06 · deporte con días fijos | Pregunta «¿Qué días lo haces?»; «deporte extra» automático en esos días, sin pierna pesada el día antes, volumen de pierna igual. |
| D-P9-07 · tarjeta de sueño | Sin registros, sale de lo contestado. |
| D-P9-08 · cifras a mano | reglas.json 2026.12.17 y migración `20261217121341_registro_reglas_2026_12_17.sql`. |

## Pendiente y por qué

| Pendiente | Por qué no se hizo ahora |
| --- | --- |
| D-P9-09 · abdomen 1 vez en parte de las rutinas de 3 días | Menor; avisa en las notas, no bloquea. |
| Proteína total de la dieta por encima de la meta en el usuario 5 (190 g frente a 115 g; animal 118 g) | Es el criterio actual: la lista mide la proteína animal y los cereales suman aparte. Revisar si el método quiere medir la total. |

## Siguientes funciones de la §14.2 (valor frente a esfuerzo)

1. **Gráfica por ejercicio (1RM estimado y mejor serie).** Valor alto, esfuerzo bajo: el 1RM ya se calcula en `progression.ts` y las series están guardadas; falta la gráfica.
2. **Recordatorios inteligentes.** Valor alto, esfuerzo bajo-medio: ya hay recordatorios por `pg_cron` y avisos push; faltan los disparadores (comida antes de entrenar, cafeína, dormir, pesaje).
3. **Lista de compras automática.** Valor alto, esfuerzo medio: la dieta tiene alimentos y gramos por comida, y `mealPrep` ya pasa cocido a crudo; falta agrupar por sección y el presupuesto.
4. **Mapa muscular en el 3D.** Valor alto, esfuerzo medio: el maniquí ya pinta zonas por píxel; falta pasarle series por músculo de la semana.
5. **Predicción de la meta con rango.** Valor medio-alto, esfuerzo medio: hay mediciones y tendencias; falta el modelo con su rango y la cifra en reglas.json.
6. **Planificador de meal prep.** Valor medio, esfuerzo bajo-medio: la base (D4 y `mealPrep`) existe; falta la vista por recipiente.
7. **Modo viaje o semana complicada.** Valor medio, esfuerzo medio: R16 y «Comer fuera» existen como plantilla y contenido; falta el interruptor temporal.
8. **Logros y rachas sobrios.** Valor medio, esfuerzo bajo, pero menos prioritario por el criterio de no gamificar.
9. **Reporte para el coach o nutricionista.** Valor medio, esfuerzo medio: ya existe el PDF del plan; falta progreso, cargas y fotos.
10. **Modo sin conexión en la sesión.** Valor alto en el gimnasio, esfuerzo alto (cola local y sincronización con conflictos).
